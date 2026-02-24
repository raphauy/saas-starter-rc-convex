import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireSuperadmin } from "./lib/auth";

// === Queries ===

export const get = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    await requireSuperadmin(ctx);
    const config = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    return config?.value ?? null;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperadmin(ctx);
    return await ctx.db.query("systemConfig").collect();
  },
});

// === Mutations ===

export const set = mutation({
  args: {
    key: v.string(),
    value: v.any(),
  },
  handler: async (ctx, { key, value }) => {
    await requireSuperadmin(ctx);

    const existing = await ctx.db
      .query("systemConfig")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { value, updatedAt: Date.now() });
      return existing._id;
    } else {
      return await ctx.db.insert("systemConfig", {
        key,
        value,
        updatedAt: Date.now(),
      });
    }
  },
});
