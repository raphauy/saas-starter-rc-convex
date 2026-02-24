import { v } from "convex/values";
import { query, mutation, QueryCtx, MutationCtx } from "./_generated/server";
import { requireSuperadmin, requireClientMember, requireClientAdmin } from "./lib/auth";

// === Helpers ===

async function getClientBySlugInternal(ctx: QueryCtx, slug: string) {
  return await ctx.db
    .query("clients")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
}

async function generateUniqueSlug(ctx: QueryCtx | MutationCtx, baseName: string): Promise<string> {
  const baseSlug = baseName
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  let slug = baseSlug || "client";
  let suffix = 0;

  while (
    await ctx.db
      .query("clients")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique()
  ) {
    suffix++;
    slug = `${baseSlug}-${suffix}`;
  }

  return slug;
}

// === Queries ===

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);
    const clients = await ctx.db.query("clients").order("desc").collect();

    // Enrich with evolutionServer info and user count
    return await Promise.all(
      clients.map(async (client) => {
        const evolutionServer = client.evolutionServerId
          ? await ctx.db.get(client.evolutionServerId)
          : null;
        const userCount = (
          await ctx.db
            .query("clientUsers")
            .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
            .collect()
        ).length;
        return {
          ...client,
          evolutionServer: evolutionServer
            ? { _id: evolutionServer._id, name: evolutionServer.name, isActive: evolutionServer.isActive }
            : null,
          _count: { users: userCount },
        };
      })
    );
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const client = await getClientBySlugInternal(ctx, slug);
    if (!client) return null;

    const evolutionServer = client.evolutionServerId
      ? await ctx.db.get(client.evolutionServerId)
      : null;
    const userCount = (
      await ctx.db
        .query("clientUsers")
        .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
        .collect()
    ).length;

    return {
      ...client,
      evolutionServer: evolutionServer
        ? { _id: evolutionServer._id, name: evolutionServer.name, url: evolutionServer.url, isActive: evolutionServer.isActive }
        : null,
      _count: { users: userCount },
    };
  },
});

export const getById = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, { clientId }) => {
    await requireSuperadmin(ctx);
    const client = await ctx.db.get(clientId);
    if (!client) return null;

    const evolutionServer = client.evolutionServerId
      ? await ctx.db.get(client.evolutionServerId)
      : null;
    const userCount = (
      await ctx.db
        .query("clientUsers")
        .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
        .collect()
    ).length;

    return {
      ...client,
      evolutionServer: evolutionServer
        ? { _id: evolutionServer._id, name: evolutionServer.name, url: evolutionServer.url, isActive: evolutionServer.isActive }
        : null,
      _count: { users: userCount },
    };
  },
});

export const getClientStats = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, { clientId }) => {
    await requireSuperadmin(ctx);
    const client = await ctx.db.get(clientId);
    if (!client) throw new Error("Cliente no encontrado");

    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();

    const totalUsers = clientUsers.length;
    const adminUsers = clientUsers.filter((cu) => cu.role === "admin").length;
    const operatorUsers = clientUsers.filter((cu) => cu.role === "operator").length;

    const totalContacts = (
      await ctx.db
        .query("contacts")
        .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
        .collect()
    ).length;

    const totalConversations = (
      await ctx.db
        .query("conversations")
        .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
        .collect()
    ).length;

    return {
      totalUsers,
      adminUsers,
      operatorUsers,
      totalContacts,
      totalConversations,
    };
  },
});

export const getClientDashboardStats = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const { client } = await requireClientMember(ctx, slug);

    const totalContacts = (
      await ctx.db
        .query("contacts")
        .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
        .collect()
    ).length;

    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    const activeConversations = conversations.filter((c) => c.status === "ACTIVE").length;

    const whatsappInstances = (
      await ctx.db
        .query("whatsappInstances")
        .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
        .collect()
    ).filter((i) => i.isActive).length;

    return {
      totalContacts,
      activeConversations,
      whatsappInstances,
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    name: v.string(),
    slug: v.optional(v.string()),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    evolutionServerId: v.optional(v.id("evolutionServers")),
    settings: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    await requireSuperadmin(ctx);

    const slug = args.slug || (await generateUniqueSlug(ctx, args.name));

    // Check slug uniqueness
    const existing = await getClientBySlugInternal(ctx, slug);
    if (existing) throw new Error("El slug ya está en uso");

    const clientId = await ctx.db.insert("clients", {
      name: args.name,
      slug,
      description: args.description,
      image: args.image,
      evolutionServerId: args.evolutionServerId,
      settings: args.settings ?? {},
      isActive: true,
      updatedAt: Date.now(),
    });

    return clientId;
  },
});

export const update = mutation({
  args: {
    clientId: v.id("clients"),
    name: v.optional(v.string()),
    slug: v.optional(v.string()),
    description: v.optional(v.string()),
    image: v.optional(v.union(v.string(), v.null())),
    evolutionServerId: v.optional(v.union(v.id("evolutionServers"), v.null())),
    settings: v.optional(v.any()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, { clientId, ...updates }) => {
    await requireSuperadmin(ctx);

    const client = await ctx.db.get(clientId);
    if (!client) throw new Error("Cliente no encontrado");

    // If updating slug, check uniqueness
    if (updates.slug !== undefined && updates.slug !== client.slug) {
      const existing = await getClientBySlugInternal(ctx, updates.slug);
      if (existing) throw new Error("El slug ya está en uso");
    }

    const patchData: Record<string, unknown> = { updatedAt: Date.now() };
    if (updates.name !== undefined) patchData.name = updates.name;
    if (updates.slug !== undefined) patchData.slug = updates.slug;
    if (updates.description !== undefined) patchData.description = updates.description;
    if (updates.image !== undefined) patchData.image = updates.image ?? undefined;
    if (updates.evolutionServerId !== undefined) patchData.evolutionServerId = updates.evolutionServerId ?? undefined;
    if (updates.settings !== undefined) patchData.settings = updates.settings;
    if (updates.isActive !== undefined) patchData.isActive = updates.isActive;

    await ctx.db.patch(clientId, patchData);
    return clientId;
  },
});

export const remove = mutation({
  args: { clientId: v.id("clients") },
  handler: async (ctx, { clientId }) => {
    await requireSuperadmin(ctx);

    const client = await ctx.db.get(clientId);
    if (!client) throw new Error("Cliente no encontrado");

    // Cascade delete: clientUsers
    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();
    for (const cu of clientUsers) {
      await ctx.db.delete(cu._id);
    }

    // Cascade delete: clientUserInvitations
    const invitations = await ctx.db
      .query("clientUserInvitations")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();
    for (const inv of invitations) {
      await ctx.db.delete(inv._id);
    }

    // Cascade delete: contacts
    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();
    for (const contact of contacts) {
      await ctx.db.delete(contact._id);
    }

    // Cascade delete: conversations and their messages/messageParts
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();
    for (const conv of conversations) {
      // Delete messages and their parts
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversationId", (q) => q.eq("conversationId", conv._id))
        .collect();
      for (const msg of messages) {
        const parts = await ctx.db
          .query("messageParts")
          .withIndex("by_messageId", (q) => q.eq("messageId", msg._id))
          .collect();
        for (const part of parts) {
          await ctx.db.delete(part._id);
        }
        await ctx.db.delete(msg._id);
      }

      // Delete read statuses for this conversation
      const readStatuses = await ctx.db
        .query("conversationReadStatuses")
        .withIndex("by_conversationId", (q) => q.eq("conversationId", conv._id))
        .collect();
      for (const rs of readStatuses) {
        await ctx.db.delete(rs._id);
      }

      await ctx.db.delete(conv._id);
    }

    // Cascade delete: whatsappInstances
    const instances = await ctx.db
      .query("whatsappInstances")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();
    for (const inst of instances) {
      await ctx.db.delete(inst._id);
    }

    await ctx.db.delete(clientId);
    return { deleted: true, name: client.name };
  },
});

export const updateSettings = mutation({
  args: {
    slug: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.union(v.string(), v.null())),
  },
  handler: async (ctx, { slug, name, description, image }) => {
    const { client } = await requireClientAdmin(ctx, slug);

    const patchData: Record<string, unknown> = { updatedAt: Date.now(), name };
    if (description !== undefined) patchData.description = description;
    if (image !== undefined) patchData.image = image ?? undefined;

    await ctx.db.patch(client._id, patchData);
    return client._id;
  },
});

export const generateSlug = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    await requireSuperadmin(ctx);
    return await generateUniqueSlug(ctx, name);
  },
});
