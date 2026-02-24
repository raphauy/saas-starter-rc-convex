import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireSuperadmin } from "./lib/auth";

// === Queries ===

export const list = query({
  args: { includeInactive: v.optional(v.boolean()) },
  handler: async (ctx, { includeInactive }) => {
    await requireSuperadmin(ctx);

    let servers;
    if (includeInactive === false) {
      servers = await ctx.db
        .query("evolutionServers")
        .withIndex("by_isActive", (q) => q.eq("isActive", true))
        .order("desc")
        .collect();
    } else {
      servers = await ctx.db.query("evolutionServers").order("desc").collect();
    }

    // Enrich with client count
    return await Promise.all(
      servers.map(async (server) => {
        const clientCount = (
          await ctx.db
            .query("clients")
            .withIndex("by_evolutionServerId", (q) => q.eq("evolutionServerId", server._id))
            .collect()
        ).length;
        return {
          ...server,
          _count: { clients: clientCount },
        };
      })
    );
  },
});

export const getById = query({
  args: { serverId: v.id("evolutionServers") },
  handler: async (ctx, { serverId }) => {
    await requireSuperadmin(ctx);
    const server = await ctx.db.get(serverId);
    if (!server) return null;

    const clientCount = (
      await ctx.db
        .query("clients")
        .withIndex("by_evolutionServerId", (q) => q.eq("evolutionServerId", server._id))
        .collect()
    ).length;

    return {
      ...server,
      _count: { clients: clientCount },
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    name: v.string(),
    url: v.string(),
    apiKey: v.string(),
    allowedIps: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireSuperadmin(ctx);

    // Store apiKey as-is for now (encryption handled separately)
    return await ctx.db.insert("evolutionServers", {
      name: args.name,
      url: args.url,
      apiKey: args.apiKey,
      allowedIps: args.allowedIps,
      isActive: true,
      updatedAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    serverId: v.id("evolutionServers"),
    name: v.optional(v.string()),
    url: v.optional(v.string()),
    apiKey: v.optional(v.string()),
    allowedIps: v.optional(v.union(v.string(), v.null())),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, { serverId, ...updates }) => {
    await requireSuperadmin(ctx);

    const server = await ctx.db.get(serverId);
    if (!server) throw new Error("Servidor no encontrado");

    const patchData: Record<string, unknown> = { updatedAt: Date.now() };
    if (updates.name !== undefined) patchData.name = updates.name;
    if (updates.url !== undefined) patchData.url = updates.url;
    if (updates.apiKey !== undefined) patchData.apiKey = updates.apiKey;
    if (updates.allowedIps !== undefined) patchData.allowedIps = updates.allowedIps ?? undefined;
    if (updates.isActive !== undefined) patchData.isActive = updates.isActive;

    await ctx.db.patch(serverId, patchData);
    return serverId;
  },
});

export const remove = mutation({
  args: { serverId: v.id("evolutionServers") },
  handler: async (ctx, { serverId }) => {
    await requireSuperadmin(ctx);

    const server = await ctx.db.get(serverId);
    if (!server) throw new Error("Servidor no encontrado");

    // Soft delete (mark inactive) like the Prisma service
    await ctx.db.patch(serverId, { isActive: false, updatedAt: Date.now() });
    return serverId;
  },
});
