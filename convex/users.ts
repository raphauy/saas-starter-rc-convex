import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireUser, requireSuperadmin, getUserFirstClientSlug } from "./lib/auth";
import { getAuthUserId } from "@convex-dev/auth/server";

// === Queries ===

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    return await ctx.db.get(userId);
  },
});

export const getRedirectAfterLogin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return "/login";
    const user = await ctx.db.get(userId);
    if (!user) return "/login";
    if (user.role === "superadmin") return "/admin";
    const slug = await getUserFirstClientSlug(ctx, userId);
    return slug ? `/c/${slug}` : "/";
  },
});

export const getById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await requireSuperadmin(ctx);
    return await ctx.db.get(userId);
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);
    return await ctx.db.query("users").order("desc").collect();
  },
});

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);
    return await ctx.db
      .query("users")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .collect();
  },
});

// === Mutations ===

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, {
      ...(args.name !== undefined && { name: args.name }),
      ...(args.image !== undefined && { image: args.image }),
    });
    return { success: true };
  },
});

export const completeOnboarding = mutation({
  args: { name: v.string() },
  handler: async (ctx, { name }) => {
    const user = await requireUser(ctx);
    await ctx.db.patch(user._id, { name, isOnboarded: true });
    return { success: true };
  },
});

export const updateUser = mutation({
  args: {
    userId: v.id("users"),
    name: v.optional(v.string()),
    role: v.optional(v.union(v.literal("superadmin"), v.null())),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, { userId, name, role, isActive }) => {
    await requireSuperadmin(ctx);
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("Usuario no encontrado");
    const patch: Record<string, unknown> = {};
    if (name !== undefined) patch.name = name;
    if (role !== undefined) patch.role = role === null ? undefined : role;
    if (isActive !== undefined) patch.isActive = isActive;
    await ctx.db.patch(userId, patch);
    return { success: true };
  },
});

export const deleteUser = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const admin = await requireSuperadmin(ctx);
    if (admin._id === userId) throw new Error("No puedes eliminarte a ti mismo");

    // Delete related clientUsers
    const clientUsers = await ctx.db
      .query("clientUsers")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();
    for (const cu of clientUsers) {
      await ctx.db.delete(cu._id);
    }

    // Delete related conversationReadStatuses
    const readStatuses = await ctx.db
      .query("conversationReadStatuses")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();
    for (const rs of readStatuses) {
      await ctx.db.delete(rs._id);
    }

    await ctx.db.delete(userId);
    return { success: true };
  },
});

export const getUserRoleAndFirstClient = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const slug = await getUserFirstClientSlug(ctx, user._id);
    return {
      role: user.role,
      firstClientSlug: slug,
    };
  },
});
