import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Seed the database with initial data.
 *
 * Run with:
 *   npx convex run seed:seed
 */
export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    console.log("🌱 Seeding database...");

    // 1. Find or create superadmin user
    // Convex Auth may have already created the user when they logged in via OTP
    const existingUsers = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", "rapha.uy@rapha.uy"))
      .collect();

    let superadminId;

    if (existingUsers.length > 0) {
      // Use the first user found with this email
      const user = existingUsers[0];
      superadminId = user._id;

      // Ensure role is superadmin
      if (user.role !== "superadmin" || !user.isOnboarded || user.isActive === false) {
        await ctx.db.patch(user._id, {
          role: "superadmin",
          isOnboarded: true,
          isActive: true,
          name: user.name || "Raphael",
        });
        console.log(`✅ Updated existing user to superadmin: ${user.email}`);
      } else {
        console.log(`✅ Superadmin already exists: ${user.email}`);
      }
    } else {
      superadminId = await ctx.db.insert("users", {
        email: "rapha.uy@rapha.uy",
        name: "Raphael",
        role: "superadmin",
        isOnboarded: true,
        isActive: true,
      });
      console.log("✅ Created superadmin: rapha.uy@rapha.uy");
    }

    // 2. Check if demo client already exists
    const existingClient = await ctx.db
      .query("clients")
      .withIndex("by_slug", (q) => q.eq("slug", "demo"))
      .first();

    let demoClientId;

    if (existingClient) {
      demoClientId = existingClient._id;
      console.log(`✅ Demo client already exists: ${existingClient.slug}`);
    } else {
      demoClientId = await ctx.db.insert("clients", {
        name: "Demo Company",
        slug: "demo",
        description: "Cliente de prueba para desarrollo",
        isActive: true,
        updatedAt: Date.now(),
      });
      console.log("✅ Created client: demo");
    }

    // 3. Assign superadmin as admin of demo client (if not already)
    const existingMembership = await ctx.db
      .query("clientUsers")
      .withIndex("by_userId_clientId", (q) =>
        q.eq("userId", superadminId).eq("clientId", demoClientId)
      )
      .first();

    if (existingMembership) {
      console.log("✅ Superadmin already assigned to demo client");
    } else {
      await ctx.db.insert("clientUsers", {
        userId: superadminId,
        clientId: demoClientId,
        role: "admin",
      });
      console.log("✅ Assigned rapha.uy@rapha.uy as admin of demo");
    }

    console.log("🌱 Seeding complete!");
  },
});

/**
 * Promote a user to superadmin by email.
 *
 * Run with:
 *   npx convex run seed:promoteSuperadmin '{"email": "user@example.com"}'
 */
export const promoteSuperadmin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const users = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .collect();

    if (users.length === 0) {
      console.log(`❌ No user found with email: ${email}`);
      return;
    }

    for (const user of users) {
      await ctx.db.patch(user._id, {
        role: "superadmin",
        isOnboarded: true,
        isActive: true,
      });
      console.log(`✅ Promoted ${user.email} (${user._id}) to superadmin`);
    }
  },
});
