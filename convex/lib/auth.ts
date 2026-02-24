import { QueryCtx, MutationCtx } from "../_generated/server";
import { Doc, Id } from "../_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";

export type ClientRole = "admin" | "operator";

export interface ClientAuthResult {
  user: Doc<"users">;
  client: Doc<"clients">;
  role: ClientRole;
  isAdmin: boolean;
  isSuperadmin: boolean;
}

/**
 * Get the current authenticated user or null
 */
export async function getCurrentUser(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  return await ctx.db.get(userId);
}

/**
 * Get the current authenticated user or throw
 */
export async function requireUser(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) throw new Error("No autenticado");
  if (user.isActive === false) throw new Error("Cuenta desactivada");
  return user;
}

/**
 * Require user to be superadmin
 */
export async function requireSuperadmin(ctx: QueryCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "superadmin") throw new Error("Se requiere rol superadmin");
  return user;
}

/**
 * Get user's role in a client
 */
export async function getClientUserRole(
  ctx: QueryCtx,
  userId: Id<"users">,
  clientId: Id<"clients">
): Promise<ClientRole | null> {
  const clientUser = await ctx.db
    .query("clientUsers")
    .withIndex("by_userId_clientId", (q) => q.eq("userId", userId).eq("clientId", clientId))
    .unique();
  return clientUser?.role ?? null;
}

/**
 * Get client by slug
 */
export async function getClientBySlug(
  ctx: QueryCtx,
  slug: string
): Promise<Doc<"clients"> | null> {
  return await ctx.db
    .query("clients")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
}

/**
 * Require user to be a member of the client (by slug)
 */
export async function requireClientMember(
  ctx: QueryCtx,
  slug: string
): Promise<ClientAuthResult> {
  const user = await requireUser(ctx);
  const client = await getClientBySlug(ctx, slug);
  if (!client) throw new Error("Cliente no encontrado");
  if (!client.isActive) throw new Error("Cliente inactivo");

  const isSuperadmin = user.role === "superadmin";

  if (isSuperadmin) {
    return { user, client, role: "admin", isAdmin: true, isSuperadmin: true };
  }

  const role = await getClientUserRole(ctx, user._id, client._id);
  if (!role) throw new Error("Sin acceso a este cliente");

  return { user, client, role, isAdmin: role === "admin", isSuperadmin: false };
}

/**
 * Require user to be admin of the client (by slug)
 */
export async function requireClientAdmin(
  ctx: QueryCtx,
  slug: string
): Promise<ClientAuthResult> {
  const result = await requireClientMember(ctx, slug);
  if (!result.isAdmin) throw new Error("Se requiere rol admin");
  return result;
}

/**
 * Check admin permission without throwing (by IDs)
 */
export async function checkClientAdminPermission(
  ctx: QueryCtx,
  userId: Id<"users">,
  clientId: Id<"clients">
): Promise<{ hasPermission: boolean; isSuperadmin: boolean }> {
  const user = await ctx.db.get(userId);
  if (!user) return { hasPermission: false, isSuperadmin: false };

  const isSuperadmin = user.role === "superadmin";
  if (isSuperadmin) return { hasPermission: true, isSuperadmin: true };

  const role = await getClientUserRole(ctx, userId, clientId);
  return { hasPermission: role === "admin", isSuperadmin: false };
}

/**
 * Get user's first client slug (for redirect after login)
 */
export async function getUserFirstClientSlug(
  ctx: QueryCtx,
  userId: Id<"users">
): Promise<string | null> {
  const clientUser = await ctx.db
    .query("clientUsers")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .first();
  if (!clientUser) return null;
  const client = await ctx.db.get(clientUser.clientId);
  return client?.slug ?? null;
}
