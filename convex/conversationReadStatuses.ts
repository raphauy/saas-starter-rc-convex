import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireClientMember, requireUser } from "./lib/auth";

// === Queries ===

export const getByConversationAndUser = query({
  args: {
    conversationId: v.id("conversations"),
    userId: v.id("users"),
  },
  handler: async (ctx, { conversationId, userId }) => {
    await requireUser(ctx);

    return await ctx.db
      .query("conversationReadStatuses")
      .withIndex("by_conversationId_userId", (q) =>
        q.eq("conversationId", conversationId).eq("userId", userId)
      )
      .unique();
  },
});

export const getUnreadCounts = query({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, { slug }) => {
    const { user, client } = await requireClientMember(ctx, slug);

    // Get all read statuses for this user
    const allStatuses = await ctx.db
      .query("conversationReadStatuses")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    // Filter to only conversations in this client and with unread > 0
    const unreadCounts: Array<{
      conversationId: string;
      unreadCount: number;
    }> = [];

    let totalUnread = 0;

    for (const status of allStatuses) {
      if (status.unreadCount <= 0) continue;

      const conversation = await ctx.db.get(status.conversationId);
      if (!conversation || conversation.clientId !== client._id) continue;

      unreadCounts.push({
        conversationId: status.conversationId,
        unreadCount: status.unreadCount,
      });
      totalUnread += status.unreadCount;
    }

    return { unreadCounts, totalUnread };
  },
});

// === Mutations ===

export const markAsRead = mutation({
  args: {
    slug: v.string(),
    conversationId: v.id("conversations"),
  },
  handler: async (ctx, { slug, conversationId }) => {
    const { user, client } = await requireClientMember(ctx, slug);

    // Verify conversation belongs to client
    const conversation = await ctx.db.get(conversationId);
    if (!conversation || conversation.clientId !== client._id) {
      throw new Error("Conversacion no encontrada");
    }

    const existing = await ctx.db
      .query("conversationReadStatuses")
      .withIndex("by_conversationId_userId", (q) =>
        q.eq("conversationId", conversationId).eq("userId", user._id)
      )
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
    }

    return { success: true };
  },
});

export const markAllAsRead = mutation({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, { slug }) => {
    const { user, client } = await requireClientMember(ctx, slug);

    const statuses = await ctx.db
      .query("conversationReadStatuses")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    let count = 0;
    for (const status of statuses) {
      const conversation = await ctx.db.get(status.conversationId);
      if (conversation && conversation.clientId === client._id) {
        await ctx.db.delete(status._id);
        count++;
      }
    }

    return { success: true, count };
  },
});

export const incrementUnread = mutation({
  args: {
    conversationId: v.id("conversations"),
    excludeUserId: v.optional(v.id("users")),
    clientId: v.id("clients"),
  },
  handler: async (ctx, { conversationId, excludeUserId, clientId }) => {
    // Get all active users in this client
    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
      .collect();

    const now = Date.now();

    for (const cu of clientUsers) {
      if (excludeUserId && cu.userId === excludeUserId) continue;

      // Check if user is active
      const user = await ctx.db.get(cu.userId);
      if (!user || user.isActive === false) continue;

      const existing = await ctx.db
        .query("conversationReadStatuses")
        .withIndex("by_conversationId_userId", (q) =>
          q.eq("conversationId", conversationId).eq("userId", cu.userId)
        )
        .unique();

      if (existing) {
        await ctx.db.patch(existing._id, {
          unreadCount: existing.unreadCount + 1,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("conversationReadStatuses", {
          conversationId,
          userId: cu.userId,
          unreadCount: 1,
          updatedAt: now,
        });
      }
    }

    return { success: true };
  },
});
