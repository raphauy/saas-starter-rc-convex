import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

// Enums as Convex unions
const roleValidator = v.literal("superadmin");
const clientRoleValidator = v.union(v.literal("admin"), v.literal("operator"));
const conversationStatusValidator = v.union(
  v.literal("ACTIVE"),
  v.literal("ARCHIVED"),
  v.literal("BLOCKED")
);
const messageRoleValidator = v.union(
  v.literal("user"),
  v.literal("assistant"),
  v.literal("system")
);
const messageTypeValidator = v.union(
  v.literal("INBOUND"),
  v.literal("MANUAL"),
  v.literal("EXTERNAL"),
  v.literal("SYSTEM")
);
const messagePartTypeValidator = v.union(
  v.literal("TEXT"),
  v.literal("IMAGE"),
  v.literal("AUDIO"),
  v.literal("VIDEO"),
  v.literal("DOCUMENT")
);

export default defineSchema({
  ...authTables,

  // Users - extends the auth users table with app-specific fields
  users: defineTable({
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    role: v.optional(roleValidator),
    isOnboarded: v.optional(v.boolean()),
    isActive: v.optional(v.boolean()),
    // Fields required by Convex Auth
    emailVerificationTime: v.optional(v.float64()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.float64()),
    isAnonymous: v.optional(v.boolean()),
  })
    .index("email", ["email"])
    .index("by_isActive", ["isActive"]),

  // Clients (tenants)
  clients: defineTable({
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    image: v.optional(v.string()),
    settings: v.optional(v.any()),
    isActive: v.boolean(),
    evolutionServerId: v.optional(v.id("evolutionServers")),
    updatedAt: v.float64(),
  })
    .index("by_slug", ["slug"])
    .index("by_isActive", ["isActive"])
    .index("by_evolutionServerId", ["evolutionServerId"]),

  // Client-User membership (multi-tenant)
  clientUsers: defineTable({
    userId: v.id("users"),
    clientId: v.id("clients"),
    role: clientRoleValidator,
  })
    .index("by_userId", ["userId"])
    .index("by_clientId", ["clientId"])
    .index("by_userId_clientId", ["userId", "clientId"]),

  // Evolution API Servers
  evolutionServers: defineTable({
    name: v.string(),
    url: v.string(),
    apiKey: v.string(), // encrypted
    isActive: v.boolean(),
    allowedIps: v.optional(v.string()),
    updatedAt: v.float64(),
  })
    .index("by_name", ["name"])
    .index("by_isActive", ["isActive"]),

  // WhatsApp Instances
  whatsappInstances: defineTable({
    instanceId: v.string(),
    instanceName: v.string(),
    name: v.string(),
    slug: v.string(),
    phoneNumber: v.optional(v.string()),
    profileName: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
    isActive: v.boolean(),
    isResponseEnabled: v.boolean(),
    clientId: v.id("clients"),
    evolutionServerId: v.id("evolutionServers"),
    updatedAt: v.float64(),
  })
    .index("by_instanceId", ["instanceId"])
    .index("by_instanceName", ["instanceName"])
    .index("by_clientId", ["clientId"])
    .index("by_clientId_slug", ["clientId", "slug"])
    .index("by_evolutionServerId", ["evolutionServerId"]),

  // Superadmin Invitations
  superadminInvitations: defineTable({
    email: v.string(),
    token: v.string(),
    expiresAt: v.float64(),
    invitedById: v.id("users"),
    acceptedAt: v.optional(v.float64()),
    name: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"]),

  // Client User Invitations
  clientUserInvitations: defineTable({
    email: v.string(),
    name: v.optional(v.string()),
    token: v.string(),
    role: clientRoleValidator,
    expiresAt: v.float64(),
    acceptedAt: v.optional(v.float64()),
    clientId: v.id("clients"),
    invitedById: v.id("users"),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"])
    .index("by_clientId", ["clientId"]),

  // Contacts
  contacts: defineTable({
    firstName: v.string(),
    lastName: v.optional(v.string()),
    phone: v.string(),
    email: v.optional(v.string()),
    isActive: v.boolean(),
    clientId: v.id("clients"),
    profilePictureUrl: v.optional(v.string()),
    updatedAt: v.float64(),
  })
    .index("by_clientId", ["clientId"])
    .index("by_clientId_phone", ["clientId", "phone"])
    .index("by_isActive", ["isActive"]),

  // Conversations
  conversations: defineTable({
    clientId: v.id("clients"),
    contactId: v.id("contacts"),
    whatsappInstanceId: v.optional(v.id("whatsappInstances")),
    status: conversationStatusValidator,
    lastMessageAt: v.optional(v.float64()),
    lastInboundAt: v.optional(v.float64()),
    lastOutboundAt: v.optional(v.float64()),
    metadata: v.optional(v.any()),
    updatedAt: v.float64(),
  })
    .index("by_clientId", ["clientId"])
    .index("by_contactId", ["contactId"])
    .index("by_whatsappInstanceId", ["whatsappInstanceId"])
    .index("by_status", ["status"])
    .index("by_lastMessageAt", ["lastMessageAt"])
    .index("by_clientId_contactId_whatsappInstanceId", [
      "clientId",
      "contactId",
      "whatsappInstanceId",
    ]),

  // Messages
  messages: defineTable({
    conversationId: v.id("conversations"),
    role: messageRoleValidator,
    type: messageTypeValidator,
    evolutionMessageId: v.optional(v.string()),
    metadata: v.optional(v.any()),
  })
    .index("by_conversationId", ["conversationId"])
    .index("by_evolutionMessageId", ["evolutionMessageId"])
    .index("by_role", ["role"])
    .index("by_type", ["type"]),

  // Message Parts (multimedia content)
  messageParts: defineTable({
    messageId: v.id("messages"),
    type: messagePartTypeValidator,
    content: v.any(),
    order: v.float64(),
    fileUrl: v.optional(v.string()),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.float64()),
    mimeType: v.optional(v.string()),
  })
    .index("by_messageId", ["messageId"])
    .index("by_type", ["type"]),

  // Conversation Read Status
  conversationReadStatuses: defineTable({
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    unreadCount: v.float64(),
    lastReadAt: v.optional(v.float64()),
    updatedAt: v.float64(),
  })
    .index("by_conversationId_userId", ["conversationId", "userId"])
    .index("by_userId", ["userId"])
    .index("by_conversationId", ["conversationId"]),

  // System Config (key-value store)
  systemConfig: defineTable({
    key: v.string(),
    value: v.any(),
    updatedAt: v.float64(),
  }).index("by_key", ["key"]),
});
