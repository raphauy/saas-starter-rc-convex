import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireClientMember } from "./lib/auth";

// === Queries ===

export const listByClient = query({
  args: {
    slug: v.string(),
    status: v.optional(
      v.union(v.literal("ACTIVE"), v.literal("ARCHIVED"), v.literal("BLOCKED"))
    ),
    whatsappInstanceId: v.optional(v.id("whatsappInstances")),
    search: v.optional(v.string()),
  },
  handler: async (ctx, { slug, status, whatsappInstanceId, search }) => {
    const { client } = await requireClientMember(ctx, slug);

    let conversations = await ctx.db
      .query("conversations")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    // Apply filters
    if (status) {
      conversations = conversations.filter((c) => c.status === status);
    }
    if (whatsappInstanceId) {
      conversations = conversations.filter(
        (c) => c.whatsappInstanceId === whatsappInstanceId
      );
    }

    // Order by lastMessageAt desc (nulls last)
    conversations.sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0));

    // Enrich with contact and whatsappInstance info
    const enriched = await Promise.all(
      conversations.map(async (conv) => {
        const contact = await ctx.db.get(conv.contactId);
        const whatsappInstance = conv.whatsappInstanceId
          ? await ctx.db.get(conv.whatsappInstanceId)
          : null;

        // Count messages
        const messages = await ctx.db
          .query("messages")
          .withIndex("by_conversationId", (q) =>
            q.eq("conversationId", conv._id)
          )
          .collect();

        return {
          ...conv,
          contact: contact
            ? {
                _id: contact._id,
                firstName: contact.firstName,
                lastName: contact.lastName,
                phone: contact.phone,
                profilePictureUrl: contact.profilePictureUrl,
              }
            : null,
          whatsappInstance: whatsappInstance
            ? {
                _id: whatsappInstance._id,
                name: whatsappInstance.name,
                instanceName: whatsappInstance.instanceName,
                phoneNumber: whatsappInstance.phoneNumber,
                profilePictureUrl: whatsappInstance.profilePictureUrl,
              }
            : null,
          messageCount: messages.length,
        };
      })
    );

    // Apply search filter on contact name/phone after enrichment
    if (search) {
      const term = search.toLowerCase();
      return enriched.filter((c) => {
        if (!c.contact) return false;
        const firstName = c.contact.firstName?.toLowerCase() ?? "";
        const lastName = c.contact.lastName?.toLowerCase() ?? "";
        const phone = c.contact.phone ?? "";
        return (
          firstName.includes(term) ||
          lastName.includes(term) ||
          phone.includes(term)
        );
      });
    }

    return enriched;
  },
});

export const getById = query({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, { slug, conversationId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    const contact = await ctx.db.get(conversation.contactId);
    const whatsappInstance = conversation.whatsappInstanceId
      ? await ctx.db.get(conversation.whatsappInstanceId)
      : null;

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", conversationId)
      )
      .collect();

    return {
      ...conversation,
      contact: contact
        ? {
            _id: contact._id,
            firstName: contact.firstName,
            lastName: contact.lastName,
            phone: contact.phone,
            profilePictureUrl: contact.profilePictureUrl,
          }
        : null,
      whatsappInstance: whatsappInstance
        ? {
            _id: whatsappInstance._id,
            name: whatsappInstance.name,
            instanceName: whatsappInstance.instanceName,
            phoneNumber: whatsappInstance.phoneNumber,
            profilePictureUrl: whatsappInstance.profilePictureUrl,
          }
        : null,
      messageCount: messages.length,
    };
  },
});

export const getCounts = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const { client } = await requireClientMember(ctx, slug);

    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    const all = conversations.length;
    const active = conversations.filter((c) => c.status === "ACTIVE").length;
    const archived = conversations.filter((c) => c.status === "ARCHIVED").length;

    return { all, active, archived };
  },
});

// === Mutations ===

export const getOrCreate = mutation({
  args: {
    clientId: v.id("clients"),
    contactId: v.id("contacts"),
    whatsappInstanceId: v.id("whatsappInstances"),
  },
  handler: async (ctx, { clientId, contactId, whatsappInstanceId }) => {
    // Check for existing conversation with this exact combination
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_clientId_contactId_whatsappInstanceId", (q) =>
        q
          .eq("clientId", clientId)
          .eq("contactId", contactId)
          .eq("whatsappInstanceId", whatsappInstanceId)
      )
      .unique();

    if (existing) {
      return existing._id;
    }

    const now = Date.now();
    const conversationId = await ctx.db.insert("conversations", {
      clientId,
      contactId,
      whatsappInstanceId,
      status: "ACTIVE",
      updatedAt: now,
    });

    return conversationId;
  },
});

export const updateStatus = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
    status: v.union(
      v.literal("ACTIVE"),
      v.literal("ARCHIVED"),
      v.literal("BLOCKED")
    ),
  },
  handler: async (ctx, { slug, conversationId, status }) => {
    const { client } = await requireClientMember(ctx, slug);
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    await ctx.db.patch(conversationId, { status, updatedAt: Date.now() });
    return { success: true };
  },
});

export const archive = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, { slug, conversationId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    await ctx.db.patch(conversationId, {
      status: "ARCHIVED",
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

export const unarchive = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, { slug, conversationId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    await ctx.db.patch(conversationId, {
      status: "ACTIVE",
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

export const updateTimestamps = mutation({
  args: {
    conversationId: v.id("conversations"),
    isInbound: v.boolean(),
  },
  handler: async (ctx, { conversationId, isInbound }) => {
    const now = Date.now();
    const patch: Record<string, unknown> = {
      lastMessageAt: now,
      updatedAt: now,
    };

    if (isInbound) {
      patch.lastInboundAt = now;
    } else {
      patch.lastOutboundAt = now;
    }

    await ctx.db.patch(conversationId, patch);
  },
});
