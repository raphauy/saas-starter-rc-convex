import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireClientAdmin } from "./lib/auth";

// === Queries ===

export const listByClient = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const { client } = await requireClientAdmin(ctx, slug);

    const invitations = await ctx.db
      .query("clientUserInvitations")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .order("desc")
      .collect();

    // Enrich with inviter info
    const enriched = await Promise.all(
      invitations.map(async (inv) => {
        const invitedBy = await ctx.db.get(inv.invitedById);
        return {
          ...inv,
          invitedBy: invitedBy
            ? { _id: invitedBy._id, name: invitedBy.name, email: invitedBy.email }
            : null,
        };
      })
    );
    return enriched;
  },
});

export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const invitation = await ctx.db
      .query("clientUserInvitations")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();

    if (!invitation) return null;

    const [client, invitedBy] = await Promise.all([
      ctx.db.get(invitation.clientId),
      ctx.db.get(invitation.invitedById),
    ]);

    return {
      ...invitation,
      client: client
        ? { _id: client._id, name: client.name, slug: client.slug, image: client.image }
        : null,
      invitedBy: invitedBy
        ? { _id: invitedBy._id, name: invitedBy.name, email: invitedBy.email }
        : null,
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    slug: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("operator")),
    expiresInDays: v.optional(v.float64()),
  },
  handler: async (ctx, args) => {
    const { user: admin, client } = await requireClientAdmin(ctx, args.slug);
    const expiresInDays = args.expiresInDays ?? 7;

    if (!client.isActive) {
      throw new Error("El cliente no esta activo");
    }

    // Check if user already belongs to client
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();

    if (existingUser) {
      const existingClientUser = await ctx.db
        .query("clientUsers")
        .withIndex("by_userId_clientId", (q) =>
          q.eq("userId", existingUser._id).eq("clientId", client._id)
        )
        .unique();

      if (existingClientUser) {
        throw new Error("Este usuario ya pertenece al cliente");
      }
    }

    // Check for pending invitation
    const existingInvitations = await ctx.db
      .query("clientUserInvitations")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    const now = Date.now();
    const pendingInvitation = existingInvitations.find(
      (inv) => inv.email === args.email && !inv.acceptedAt && inv.expiresAt > now
    );

    if (pendingInvitation) {
      throw new Error("Ya existe una invitacion pendiente para este correo electronico");
    }

    // Generate token
    const token = crypto.randomUUID() + crypto.randomUUID();
    const expiresAt = now + expiresInDays * 24 * 60 * 60 * 1000;

    const invitationId = await ctx.db.insert("clientUserInvitations", {
      email: args.email,
      name: args.name,
      token,
      role: args.role,
      expiresAt,
      clientId: client._id,
      invitedById: admin._id,
    });

    // Schedule email sending
    const inviterName = admin.name || admin.email || "Admin";
    await ctx.scheduler.runAfter(0, internal.emails.sendClientUserInvitationEmail, {
      to: args.email,
      inviterName,
      clientName: client.name,
      clientImage: client.image,
      role: args.role,
      token,
      expiresInDays,
    });

    return { invitationId, token };
  },
});

export const accept = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const invitation = await ctx.db
      .query("clientUserInvitations")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();

    if (!invitation) throw new Error("Invitacion no encontrada");
    if (invitation.expiresAt < Date.now()) throw new Error("La invitacion ha expirado");
    if (invitation.acceptedAt) throw new Error("La invitacion ya fue aceptada");

    const client = await ctx.db.get(invitation.clientId);
    if (!client) throw new Error("Cliente no encontrado");
    if (!client.isActive) throw new Error("El cliente ya no esta activo");

    // Find user by email
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", invitation.email))
      .unique();

    if (!user) throw new Error("Debes iniciar sesion con el correo de la invitacion primero");

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, { acceptedAt: Date.now() });

    // Update name if needed
    if (invitation.name && !user.name) {
      await ctx.db.patch(user._id, { name: invitation.name });
    }

    // Superadmins have automatic access, no need to create clientUser
    if (user.role === "superadmin") {
      return { success: true, clientSlug: client.slug };
    }

    // Check if already a member
    const existingClientUser = await ctx.db
      .query("clientUsers")
      .withIndex("by_userId_clientId", (q) =>
        q.eq("userId", user._id).eq("clientId", invitation.clientId)
      )
      .unique();

    if (!existingClientUser) {
      await ctx.db.insert("clientUsers", {
        userId: user._id,
        clientId: invitation.clientId,
        role: invitation.role,
      });
    }

    return { success: true, clientSlug: client.slug };
  },
});

export const remove = mutation({
  args: {
    slug: v.string(),
    invitationId: v.id("clientUserInvitations"),
  },
  handler: async (ctx, { slug, invitationId }) => {
    const { client } = await requireClientAdmin(ctx, slug);

    const invitation = await ctx.db.get(invitationId);
    if (!invitation) throw new Error("Invitacion no encontrada");
    if (invitation.clientId !== client._id) {
      throw new Error("La invitacion no pertenece a este cliente");
    }
    if (invitation.acceptedAt) {
      throw new Error("No se puede cancelar una invitacion ya aceptada");
    }

    await ctx.db.delete(invitationId);
    return { success: true };
  },
});

export const cleanupExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const allInvitations = await ctx.db
      .query("clientUserInvitations")
      .collect();

    let deleted = 0;
    for (const inv of allInvitations) {
      if (!inv.acceptedAt && inv.expiresAt < now) {
        await ctx.db.delete(inv._id);
        deleted++;
      }
    }
    return { deleted };
  },
});
