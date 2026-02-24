import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { requireClientMember, requireClientAdmin } from "./lib/auth";

// === Queries ===

export const listByClient = query({
  args: {
    slug: v.string(),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, { slug, isActive }) => {
    const { client } = await requireClientMember(ctx, slug);

    let q = ctx.db
      .query("contacts")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id));

    const contacts = await q.collect();

    if (isActive !== undefined) {
      return contacts.filter((c) => c.isActive === isActive);
    }

    return contacts;
  },
});

export const getById = query({
  args: {
    slug: v.string(),
    contactId: v.id("contacts"),
  },
  handler: async (ctx, { slug, contactId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const contact = await ctx.db.get(contactId);
    if (!contact || contact.clientId !== client._id) {
      throw new Error("Contacto no encontrado");
    }

    // Include recent conversations
    const conversations = await ctx.db
      .query("conversations")
      .withIndex("by_contactId", (q) => q.eq("contactId", contactId))
      .collect();

    const recentConversations = conversations
      .sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0))
      .slice(0, 5);

    return { ...contact, conversations: recentConversations };
  },
});

export const search = query({
  args: {
    slug: v.string(),
    searchTerm: v.string(),
  },
  handler: async (ctx, { slug, searchTerm }) => {
    const { client } = await requireClientMember(ctx, slug);
    const term = searchTerm.toLowerCase();

    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_clientId", (q) => q.eq("clientId", client._id))
      .collect();

    return contacts.filter((c) => {
      const firstName = c.firstName?.toLowerCase() ?? "";
      const lastName = c.lastName?.toLowerCase() ?? "";
      const phone = c.phone ?? "";
      const email = c.email?.toLowerCase() ?? "";
      return (
        firstName.includes(term) ||
        lastName.includes(term) ||
        phone.includes(term) ||
        email.includes(term)
      );
    });
  },
});

// === Mutations ===

export const create = mutation({
  args: {
    slug: v.string(),
    firstName: v.string(),
    lastName: v.optional(v.string()),
    phone: v.string(),
    email: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
  },
  handler: async (ctx, { slug, ...data }) => {
    const { client } = await requireClientMember(ctx, slug);

    const contactId = await ctx.db.insert("contacts", {
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email,
      profilePictureUrl: data.profilePictureUrl,
      isActive: true,
      clientId: client._id,
      updatedAt: Date.now(),
    });

    return contactId;
  },
});

export const update = mutation({
  args: {
    slug: v.string(),
    contactId: v.id("contacts"),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
  },
  handler: async (ctx, { slug, contactId, ...updates }) => {
    const { client } = await requireClientMember(ctx, slug);
    const contact = await ctx.db.get(contactId);
    if (!contact || contact.clientId !== client._id) {
      throw new Error("Contacto no encontrado");
    }

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (updates.firstName !== undefined) patch.firstName = updates.firstName;
    if (updates.lastName !== undefined) patch.lastName = updates.lastName;
    if (updates.phone !== undefined) patch.phone = updates.phone;
    if (updates.email !== undefined) patch.email = updates.email;
    if (updates.profilePictureUrl !== undefined) patch.profilePictureUrl = updates.profilePictureUrl;

    await ctx.db.patch(contactId, patch);
    return { success: true };
  },
});

export const remove = mutation({
  args: {
    slug: v.string(),
    contactId: v.id("contacts"),
  },
  handler: async (ctx, { slug, contactId }) => {
    const { client } = await requireClientAdmin(ctx, slug);
    const contact = await ctx.db.get(contactId);
    if (!contact || contact.clientId !== client._id) {
      throw new Error("Contacto no encontrado");
    }

    await ctx.db.delete(contactId);
    return { success: true };
  },
});

export const toggleActive = mutation({
  args: {
    slug: v.string(),
    contactId: v.id("contacts"),
  },
  handler: async (ctx, { slug, contactId }) => {
    const { client } = await requireClientMember(ctx, slug);
    const contact = await ctx.db.get(contactId);
    if (!contact || contact.clientId !== client._id) {
      throw new Error("Contacto no encontrado");
    }

    await ctx.db.patch(contactId, {
      isActive: !contact.isActive,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

export const getOrCreateByPhone = mutation({
  args: {
    clientId: v.id("clients"),
    phone: v.string(),
    firstName: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
  },
  handler: async (ctx, { clientId, phone, firstName, profilePictureUrl }) => {
    // Look up existing contact by phone within client
    const existing = await ctx.db
      .query("contacts")
      .withIndex("by_clientId_phone", (q) =>
        q.eq("clientId", clientId).eq("phone", phone)
      )
      .unique();

    if (existing) {
      // Update profile picture if provided and different
      if (profilePictureUrl && profilePictureUrl !== existing.profilePictureUrl) {
        await ctx.db.patch(existing._id, {
          profilePictureUrl,
          updatedAt: Date.now(),
        });
      }
      return existing._id;
    }

    // Create new contact
    const contactId = await ctx.db.insert("contacts", {
      firstName: firstName ?? phone,
      phone,
      profilePictureUrl,
      isActive: true,
      clientId,
      updatedAt: Date.now(),
    });

    return contactId;
  },
});
