import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireClientMember } from "./lib/auth";

const messagePartValidator = v.object({
  type: v.union(
    v.literal("TEXT"),
    v.literal("IMAGE"),
    v.literal("AUDIO"),
    v.literal("VIDEO"),
    v.literal("DOCUMENT")
  ),
  content: v.any(),
  order: v.optional(v.float64()),
  fileUrl: v.optional(v.string()),
  fileName: v.optional(v.string()),
  fileSize: v.optional(v.float64()),
  mimeType: v.optional(v.string()),
});

// === Queries ===

export const listByConversation = query({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
    limit: v.optional(v.float64()),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, { slug, conversationId, limit: rawLimit, cursor }) => {
    const { client } = await requireClientMember(ctx, slug);
    const limit = rawLimit ?? 50;

    // Verify conversation belongs to client
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    // Get messages ordered by creation time (desc for pagination)
    let messages = await ctx.db
      .query("messages")
      .withIndex("by_conversationId", (q) =>
        q.eq("conversationId", conversationId)
      )
      .order("desc")
      .collect();

    // Apply cursor-based pagination
    if (cursor) {
      const cursorIndex = messages.findIndex((m) => m._id === cursor);
      if (cursorIndex !== -1) {
        messages = messages.slice(cursorIndex + 1);
      }
    }

    const hasMore = messages.length > limit;
    const items = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? items[items.length - 1]?._id : undefined;

    // Enrich with parts and reverse for chronological order
    const enriched = await Promise.all(
      items.map(async (msg) => {
        const parts = await ctx.db
          .query("messageParts")
          .withIndex("by_messageId", (q) => q.eq("messageId", msg._id))
          .collect();

        // Sort parts by order
        parts.sort((a, b) => a.order - b.order);

        return { ...msg, parts };
      })
    );

    // Reverse for chronological order (oldest first)
    enriched.reverse();

    return {
      messages: enriched,
      hasMore,
      nextCursor,
    };
  },
});

export const getById = query({
  args: {
    slug: v.string(),
    messageId: v.id("messages"),
  },
  handler: async (ctx, { slug, messageId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const message = await ctx.db.get(messageId);
    if (!message) throw new Error("Mensaje no encontrado");

    // Verify message belongs to client via conversation
    const conversation = await ctx.db.get(message.conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Mensaje no encontrado");
    }

    const parts = await ctx.db
      .query("messageParts")
      .withIndex("by_messageId", (q) => q.eq("messageId", messageId))
      .collect();

    parts.sort((a, b) => a.order - b.order);

    return { ...message, parts };
  },
});

export const getByEvolutionMessageId = query({
  args: { evolutionMessageId: v.string() },
  handler: async (ctx, { evolutionMessageId }) => {
    return await ctx.db
      .query("messages")
      .withIndex("by_evolutionMessageId", (q) =>
        q.eq("evolutionMessageId", evolutionMessageId)
      )
      .unique();
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
    role: v.union(
      v.literal("user"),
      v.literal("assistant"),
      v.literal("system")
    ),
    type: v.union(
      v.literal("INBOUND"),
      v.literal("MANUAL"),
      v.literal("EXTERNAL"),
      v.literal("SYSTEM")
    ),
    evolutionMessageId: v.optional(v.string()),
    metadata: v.optional(v.any()),
    parts: v.array(messagePartValidator),
  },
  handler: async (ctx, { slug, conversationId, parts, ...data }) => {
    const { client } = await requireClientMember(ctx, slug);

    // Verify conversation belongs to client
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    const messageId = await ctx.db.insert("messages", {
      conversationId,
      role: data.role,
      type: data.type,
      evolutionMessageId: data.evolutionMessageId,
      metadata: data.metadata,
    });

    // Create parts
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      await ctx.db.insert("messageParts", {
        messageId,
        type: part.type,
        content: part.content,
        order: part.order ?? i,
        fileUrl: part.fileUrl,
        fileName: part.fileName,
        fileSize: part.fileSize,
        mimeType: part.mimeType,
      });
    }

    // Update conversation timestamps
    const now = Date.now();
    const isInbound = data.type === "INBOUND";
    const timestampPatch: Record<string, unknown> = {
      lastMessageAt: now,
      updatedAt: now,
    };
    if (isInbound) {
      timestampPatch.lastInboundAt = now;
    } else {
      timestampPatch.lastOutboundAt = now;
    }
    await ctx.db.patch(conversationId, timestampPatch);

    return messageId;
  },
});

export const createFromWebhook = mutation({
  args: {
    conversationId: v.id("conversations"),
    role: v.union(
      v.literal("user"),
      v.literal("assistant"),
      v.literal("system")
    ),
    type: v.union(
      v.literal("INBOUND"),
      v.literal("MANUAL"),
      v.literal("EXTERNAL"),
      v.literal("SYSTEM")
    ),
    evolutionMessageId: v.string(),
    metadata: v.optional(v.any()),
    parts: v.array(messagePartValidator),
  },
  handler: async (ctx, { conversationId, parts, ...data }) => {
    // Check for duplicate by evolutionMessageId
    const existing = await ctx.db
      .query("messages")
      .withIndex("by_evolutionMessageId", (q) =>
        q.eq("evolutionMessageId", data.evolutionMessageId)
      )
      .unique();

    if (existing) {
      return existing._id;
    }

    const messageId = await ctx.db.insert("messages", {
      conversationId,
      role: data.role,
      type: data.type,
      evolutionMessageId: data.evolutionMessageId,
      metadata: data.metadata,
    });

    // Create parts
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      await ctx.db.insert("messageParts", {
        messageId,
        type: part.type,
        content: part.content,
        order: part.order ?? i,
        fileUrl: part.fileUrl,
        fileName: part.fileName,
        fileSize: part.fileSize,
        mimeType: part.mimeType,
      });
    }

    // Update conversation timestamps
    const now = Date.now();
    const isInbound = data.type === "INBOUND";
    const timestampPatch: Record<string, unknown> = {
      lastMessageAt: now,
      updatedAt: now,
    };
    if (isInbound) {
      timestampPatch.lastInboundAt = now;
    } else {
      timestampPatch.lastOutboundAt = now;
    }
    await ctx.db.patch(conversationId, timestampPatch);

    return messageId;
  },
});
