import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireSuperadmin } from "./lib/auth";

// === Queries ===

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);
    const invitations = await ctx.db
      .query("superadminInvitations")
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
      .query("superadminInvitations")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();

    if (!invitation) return null;

    const invitedBy = await ctx.db.get(invitation.invitedById);
    return {
      ...invitation,
      invitedBy: invitedBy
        ? { _id: invitedBy._id, name: invitedBy.name, email: invitedBy.email }
        : null,
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    email: v.string(),
    name: v.string(),
    expiresInDays: v.optional(v.float64()),
  },
  handler: async (ctx, args) => {
    const admin = await requireSuperadmin(ctx);
    const expiresInDays = args.expiresInDays ?? 7;

    // Check if user is already superadmin
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .unique();

    if (existingUser && existingUser.role === "superadmin") {
      throw new Error("Este usuario ya es superadmin");
    }

    // Check for pending invitation
    const existingInvitations = await ctx.db
      .query("superadminInvitations")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .collect();

    const now = Date.now();
    const pendingInvitation = existingInvitations.find(
      (inv) => !inv.acceptedAt && inv.expiresAt > now
    );

    if (pendingInvitation) {
      throw new Error("Ya existe una invitacion pendiente para este correo electronico");
    }

    // Generate token
    const token = crypto.randomUUID() + crypto.randomUUID();
    const expiresAt = now + expiresInDays * 24 * 60 * 60 * 1000;

    const invitationId = await ctx.db.insert("superadminInvitations", {
      email: args.email,
      name: args.name,
      token,
      expiresAt,
      invitedById: admin._id,
    });

    // Schedule email sending
    const inviterName = admin.name || admin.email || "Superadmin";
    await ctx.scheduler.runAfter(0, internal.emails.sendSuperadminInvitationEmail, {
      to: args.email,
      inviterName,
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
      .query("superadminInvitations")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();

    if (!invitation) throw new Error("Invitacion no encontrada");
    if (invitation.expiresAt < Date.now()) throw new Error("La invitacion ha expirado");
    if (invitation.acceptedAt) throw new Error("La invitacion ya fue aceptada");

    // Find user by email
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", invitation.email))
      .unique();

    if (!user) throw new Error("Debes iniciar sesion con el correo de la invitacion primero");

    // Mark invitation as accepted
    await ctx.db.patch(invitation._id, { acceptedAt: Date.now() });

    // Upgrade user to superadmin
    const updates: Record<string, unknown> = { role: "superadmin" as const };
    if (invitation.name && !user.name) {
      updates.name = invitation.name;
    }
    await ctx.db.patch(user._id, updates);

    return { success: true };
  },
});

export const remove = mutation({
  args: { invitationId: v.id("superadminInvitations") },
  handler: async (ctx, { invitationId }) => {
    await requireSuperadmin(ctx);

    const invitation = await ctx.db.get(invitationId);
    if (!invitation) throw new Error("Invitacion no encontrada");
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
      .query("superadminInvitations")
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
