import { internalQuery } from "./_generated/server";

/**
 * Internal query to get active superadmin emails.
 * Used by email actions that need to notify superadmins.
 */
export const getSuperadminEmails = internalQuery({
  args: {},
  handler: async (ctx) => {
    const superadmins = await ctx.db
      .query("users")
      .filter((q) =>
        q.and(
          q.eq(q.field("role"), "superadmin"),
          q.neq(q.field("isActive"), false)
        )
      )
      .collect();

    return superadmins
      .map((u) => u.email)
      .filter((email): email is string => !!email);
  },
});
