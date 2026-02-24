import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import {
  requireClientMember,
  requireClientAdmin,
  requireSuperadmin,
} from "./lib/auth";

// === Queries ===

export const listByClient = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const { client } = await requireClientMember(ctx, slug);

    const instances = await ctx.db
      .query("whatsappInstances")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    // Enrich with evolution server info
    const enriched = await Promise.all(
      instances.map(async (instance) => {
        const evolutionServer = await ctx.db.get(instance.evolutionServerId);
        return {
          ...instance,
          evolutionServer: evolutionServer
            ? {
                _id: evolutionServer._id,
                name: evolutionServer.name,
                url: evolutionServer.url,
              }
            : null,
        };
      })
    );

    return enriched;
  },
});

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);

    const instances = await ctx.db.query("whatsappInstances").collect();

    // Enrich with client and evolution server info
    const enriched = await Promise.all(
      instances.map(async (instance) => {
        const client = await ctx.db.get(instance.clientId);
        const evolutionServer = await ctx.db.get(instance.evolutionServerId);
        return {
          ...instance,
          client: client
            ? { _id: client._id, name: client.name, slug: client.slug }
            : null,
          evolutionServer: evolutionServer
            ? {
                _id: evolutionServer._id,
                name: evolutionServer.name,
                url: evolutionServer.url,
                apiKey: evolutionServer.apiKey,
              }
            : null,
        };
      })
    );

    return enriched;
  },
});

export const getById = query({
  args: {
    slug: v.string(),
    instanceId: v.id("whatsappInstances"),
  },
  handler: async (ctx, { slug, instanceId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const instance = await ctx.db.get(instanceId);
    if (!instance || instance.clientId !== client._id) {
      throw new Error("Instancia no encontrada");
    }

    const evolutionServer = await ctx.db.get(instance.evolutionServerId);
    const clientDoc = await ctx.db.get(instance.clientId);

    return {
      ...instance,
      client: clientDoc
        ? { _id: clientDoc._id, name: clientDoc.name, slug: clientDoc.slug }
        : null,
      evolutionServer: evolutionServer
        ? {
            _id: evolutionServer._id,
            name: evolutionServer.name,
            url: evolutionServer.url,
            apiKey: evolutionServer.apiKey,
          }
        : null,
    };
  },
});

export const getByInstanceName = query({
  args: { instanceName: v.string() },
  handler: async (ctx, { instanceName }) => {
    const instance = await ctx.db
      .query("whatsappInstances")
      .withIndex("by_instanceName", (q) =>
        q.eq("instanceName", instanceName)
      )
      .unique();

    if (!instance) return null;

    const client = await ctx.db.get(instance.clientId);
    const evolutionServer = await ctx.db.get(instance.evolutionServerId);

    return {
      ...instance,
      client: client
        ? {
            _id: client._id,
            name: client.name,
            slug: client.slug,
            evolutionServer: client.evolutionServerId
              ? await ctx.db.get(client.evolutionServerId)
              : null,
          }
        : null,
      evolutionServer: evolutionServer ?? null,
    };
  },
});

export const getByInstanceId = query({
  args: { instanceId: v.string() },
  handler: async (ctx, { instanceId }) => {
    const instance = await ctx.db
      .query("whatsappInstances")
      .withIndex("by_instanceId", (q) => q.eq("instanceId", instanceId))
      .unique();

    if (!instance) return null;

    const client = await ctx.db.get(instance.clientId);
    const evolutionServer = await ctx.db.get(instance.evolutionServerId);

    return {
      ...instance,
      client: client
        ? { _id: client._id, name: client.name, slug: client.slug }
        : null,
      evolutionServer: evolutionServer ?? null,
    };
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    slug: v.string(),
    instanceId: v.string(),
    instanceName: v.string(),
    name: v.string(),
    instanceSlug: v.string(),
    phoneNumber: v.optional(v.string()),
    profileName: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    isResponseEnabled: v.optional(v.boolean()),
    evolutionServerId: v.id("evolutionServers"),
  },
  handler: async (ctx, { slug, instanceSlug, ...data }) => {
    const { client } = await requireClientAdmin(ctx, slug);

    const id = await ctx.db.insert("whatsappInstances", {
      instanceId: data.instanceId,
      instanceName: data.instanceName,
      name: data.name,
      slug: instanceSlug,
      phoneNumber: data.phoneNumber,
      profileName: data.profileName,
      profilePictureUrl: data.profilePictureUrl,
      isActive: data.isActive ?? true,
      isResponseEnabled: data.isResponseEnabled ?? false,
      clientId: client._id,
      evolutionServerId: data.evolutionServerId,
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const update = mutation({
  args: {
    slug: v.string(),
    whatsappInstanceId: v.id("whatsappInstances"),
    instanceId: v.optional(v.string()),
    instanceName: v.optional(v.string()),
    name: v.optional(v.string()),
    instanceSlug: v.optional(v.string()),
    phoneNumber: v.optional(v.string()),
    profileName: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    isResponseEnabled: v.optional(v.boolean()),
    evolutionServerId: v.optional(v.id("evolutionServers")),
  },
  handler: async (ctx, { slug, whatsappInstanceId, instanceSlug, ...updates }) => {
    const { client } = await requireClientAdmin(ctx, slug);
    const instance = await ctx.db.get(whatsappInstanceId);
    if (!instance || instance.clientId !== client._id) {
      throw new Error("Instancia no encontrada");
    }

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (updates.instanceId !== undefined) patch.instanceId = updates.instanceId;
    if (updates.instanceName !== undefined) patch.instanceName = updates.instanceName;
    if (updates.name !== undefined) patch.name = updates.name;
    if (instanceSlug !== undefined) patch.slug = instanceSlug;
    if (updates.phoneNumber !== undefined) patch.phoneNumber = updates.phoneNumber;
    if (updates.profileName !== undefined) patch.profileName = updates.profileName;
    if (updates.profilePictureUrl !== undefined) patch.profilePictureUrl = updates.profilePictureUrl;
    if (updates.isActive !== undefined) patch.isActive = updates.isActive;
    if (updates.isResponseEnabled !== undefined) patch.isResponseEnabled = updates.isResponseEnabled;
    if (updates.evolutionServerId !== undefined) patch.evolutionServerId = updates.evolutionServerId;

    await ctx.db.patch(whatsappInstanceId, patch);
    return { success: true };
  },
});

export const remove = mutation({
  args: {
    slug: v.string(),
    whatsappInstanceId: v.id("whatsappInstances"),
  },
  handler: async (ctx, { slug, whatsappInstanceId }) => {
    const { client } = await requireClientAdmin(ctx, slug);
    const instance = await ctx.db.get(whatsappInstanceId);
    if (!instance || instance.clientId !== client._id) {
      throw new Error("Instancia no encontrada");
    }

    await ctx.db.delete(whatsappInstanceId);
    return { success: true };
  },
});
