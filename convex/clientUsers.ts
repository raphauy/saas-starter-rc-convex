import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import {
  requireUser,
  requireSuperadmin,
  requireClientMember,
  requireClientAdmin,
  getClientUserRole,
} from "./lib/auth";

// === Queries ===

export const listByClient = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const { client } = await requireClientMember(ctx, slug);

    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    // Enrich with user details, exclude superadmins from listing
    const enriched = await Promise.all(
      clientUsers.map(async (cu) => {
        const user = await ctx.db.get(cu.userId);
        return user ? { ...cu, user } : null;
      })
    );

    const filtered = enriched.filter(
      (cu): cu is NonNullable<typeof cu> => cu !== null && cu.user.role !== "superadmin"
    );

    return filtered.sort((a, b) => {
      if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
      return a._creationTime - b._creationTime;
    });
  },
});

export const getByUserAndClient = query({
  args: {
    userId: v.id("users"),
    clientId: v.id("clients"),
  },
  handler: async (ctx, { userId, clientId }) => {
    await requireUser(ctx);
    return await ctx.db
      .query("clientUsers")
      .withIndex("by_userId_clientId", (q) => q.eq("userId", userId).eq("clientId", clientId))
      .unique();
  },
});

export const getUserClients = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);

    // Superadmins can see all clients
    if (user.role === "superadmin") {
      return await ctx.db.query("clients").order("desc").collect();
    }

    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const clients = await Promise.all(
      clientUsers.map(async (cu) => {
        const client = await ctx.db.get(cu.clientId);
        return client && client.isActive ? { ...client, role: cu.role } : null;
      })
    );

    return clients.filter((c) => c !== null);
  },
});

export const getMyRoleInClient = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const result = await requireClientMember(ctx, slug);
    return {
      role: result.role,
      isAdmin: result.isAdmin,
      isSuperadmin: result.isSuperadmin,
      userId: result.user._id,
      userName: result.user.name ?? null,
      userEmail: result.user.email ?? null,
      userImage: result.user.image ?? null,
      userRole: result.user.role ?? null,
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    userId: v.id("users"),
    clientId: v.id("clients"),
    role: v.union(v.literal("admin"), v.literal("operator")),
  },
  handler: async (ctx, { userId, clientId, role }) => {
    // Require admin of this client (by ID, so we need superadmin or client admin)
    const requester = await requireUser(ctx);
    const isSuperadmin = requester.role === "superadmin";

    if (!isSuperadmin) {
      const requesterRole = await getClientUserRole(ctx, requester._id, clientId);
      if (requesterRole !== "admin") throw new Error("Se requiere rol admin");
    }

    // Check user exists
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Usuario no encontrado");

    // Check client exists
    const client = await ctx.db.get(clientId);
    if (!client) throw new Error("Cliente no encontrado");

    // Check not already a member
    const existing = await ctx.db
      .query("clientUsers")
      .withIndex("by_userId_clientId", (q) => q.eq("userId", userId).eq("clientId", clientId))
      .unique();
    if (existing) throw new Error("El usuario ya es miembro de este cliente");

    return await ctx.db.insert("clientUsers", {
      userId,
      clientId,
      role,
    });
  },
});

export const updateRole = mutation({
  args: {
    clientUserId: v.id("clientUsers"),
    slug: v.string(),
    newRole: v.union(v.literal("admin"), v.literal("operator")),
  },
  handler: async (ctx, { clientUserId, slug, newRole }) => {
    const { user: requester, client, isSuperadmin } = await requireClientAdmin(ctx, slug);

    const clientUser = await ctx.db.get(clientUserId);
    if (!clientUser) throw new Error("Usuario no encontrado en este cliente");
    if (clientUser.clientId !== client._id) throw new Error("Usuario no pertenece a este cliente");

    // Cannot demote yourself unless superadmin
    if (clientUser.userId === requester._id && newRole !== "admin" && !isSuperadmin) {
      throw new Error("No puedes cambiar tu propio rol de administrador");
    }

    // Cannot remove last admin
    if (newRole === "operator" && clientUser.role === "admin") {
      const admins = (
        await ctx.db
          .query("clientUsers")
          .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
          .collect()
      ).filter((cu) => cu.role === "admin");

      // Filter out superadmins from admin count
      let adminCount = 0;
      for (const admin of admins) {
        const u = await ctx.db.get(admin.userId);
        if (u && u.role !== "superadmin") adminCount++;
      }

      if (adminCount <= 1) {
        throw new Error("No se puede quitar el rol de administrador al último administrador");
      }
    }

    await ctx.db.patch(clientUserId, { role: newRole });
    return clientUserId;
  },
});

export const remove = mutation({
  args: {
    clientUserId: v.id("clientUsers"),
    slug: v.string(),
  },
  handler: async (ctx, { clientUserId, slug }) => {
    const { user: requester, client, isSuperadmin } = await requireClientAdmin(ctx, slug);

    const clientUser = await ctx.db.get(clientUserId);
    if (!clientUser) throw new Error("Usuario no encontrado en este cliente");
    if (clientUser.clientId !== client._id) throw new Error("Usuario no pertenece a este cliente");

    // Cannot remove yourself unless superadmin
    if (clientUser.userId === requester._id && !isSuperadmin) {
      throw new Error("No puedes eliminarte a ti mismo del cliente");
    }

    // Cannot remove last admin
    if (clientUser.role === "admin") {
      const admins = (
        await ctx.db
          .query("clientUsers")
          .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
          .collect()
      ).filter((cu) => cu.role === "admin");

      let adminCount = 0;
      for (const admin of admins) {
        const u = await ctx.db.get(admin.userId);
        if (u && u.role !== "superadmin") adminCount++;
      }

      if (adminCount <= 1) {
        throw new Error("No se puede eliminar al último administrador");
      }
    }

    await ctx.db.delete(clientUserId);
    return { success: true };
  },
});
