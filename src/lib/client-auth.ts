import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import type { ClientRole } from "@prisma/client"

/**
 * Gets a user's role in a client
 */
export async function getClientUserRole(
  userId: string,
  clientId: string
): Promise<ClientRole | null> {
  const clientUser = await prisma.clientUser.findUnique({
    where: {
      userId_clientId: { userId, clientId },
    },
    select: { role: true },
  })

  return clientUser?.role ?? null
}

/**
 * Checks if a user is admin of a client
 */
export async function isClientAdmin(
  userId: string,
  clientId: string
): Promise<boolean> {
  const role = await getClientUserRole(userId, clientId)
  return role === "admin"
}

interface ClientAuthResult {
  session: {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      role?: string | null
    }
  }
  client: {
    id: string
    name: string
    slug: string
    isActive: boolean
  }
  role: ClientRole
  isAdmin: boolean
  isSuperadmin: boolean
}

/**
 * Middleware to verify that the user is admin of the client
 * Redirects if no permission
 */
export async function requireClientAdmin(slug: string): Promise<ClientAuthResult> {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const client = await prisma.client.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
    },
  })

  if (!client) {
    redirect("/c")
  }

  if (!client.isActive) {
    redirect("/c")
  }

  const isSuperadmin = session.user.role === "superadmin"
  const role = await getClientUserRole(session.user.id, client.id)

  // Superadmins have admin access to all clients
  if (isSuperadmin) {
    return {
      session: session as ClientAuthResult["session"],
      client,
      role: "admin" as ClientRole,
      isAdmin: true,
      isSuperadmin: true,
    }
  }

  if (role !== "admin") {
    redirect(`/c/${slug}`)
  }

  return {
    session: session as ClientAuthResult["session"],
    client,
    role,
    isAdmin: true,
    isSuperadmin: false,
  }
}

/**
 * Middleware to verify that the user is a member of the client
 * Redirects if no access
 */
export async function requireClientMember(slug: string): Promise<ClientAuthResult> {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  const client = await prisma.client.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
    },
  })

  if (!client) {
    redirect("/c")
  }

  if (!client.isActive) {
    redirect("/c")
  }

  const isSuperadmin = session.user.role === "superadmin"
  const role = await getClientUserRole(session.user.id, client.id)

  // Superadmins have access to all clients
  if (isSuperadmin) {
    return {
      session: session as ClientAuthResult["session"],
      client,
      role: "admin" as ClientRole,
      isAdmin: true,
      isSuperadmin: true,
    }
  }

  if (!role) {
    redirect("/c")
  }

  return {
    session: session as ClientAuthResult["session"],
    client,
    role,
    isAdmin: role === "admin",
    isSuperadmin: false,
  }
}

/**
 * Check admin permissions without redirecting
 * Useful for Server Actions
 */
export async function checkClientAdminPermission(
  userId: string,
  clientId: string
): Promise<{ hasPermission: boolean; isSuperadmin: boolean }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  })

  if (!user) {
    return { hasPermission: false, isSuperadmin: false }
  }

  const isSuperadmin = user.role === "superadmin"

  if (isSuperadmin) {
    return { hasPermission: true, isSuperadmin: true }
  }

  const isAdmin = await isClientAdmin(userId, clientId)

  return { hasPermission: isAdmin, isSuperadmin: false }
}
