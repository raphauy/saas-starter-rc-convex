import { prisma } from "@/lib/prisma"
import type { ClientRole } from "@prisma/client"

export type ServiceResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export interface ClientUserWithDetails {
  id: string
  userId: string
  clientId: string
  role: ClientRole
  createdAt: Date
  user: {
    id: string
    email: string
    name: string | null
    image: string | null
    isActive: boolean
  }
}

export async function getClientUsers(
  clientId: string
): Promise<ClientUserWithDetails[]> {
  const clientUsers = await prisma.clientUser.findMany({
    where: {
      clientId,
      OR: [
        { user: { role: null } },
        { user: { role: { not: "superadmin" } } },
      ],
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          isActive: true,
        },
      },
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  })

  return clientUsers
}

export async function getClientUser(
  clientId: string,
  clientUserId: string
): Promise<ClientUserWithDetails | null> {
  const clientUser = await prisma.clientUser.findFirst({
    where: {
      id: clientUserId,
      clientId,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          isActive: true,
        },
      },
    },
  })

  return clientUser
}

export async function hasUserAccessToClient(
  userId: string,
  clientId: string
): Promise<boolean> {
  const clientUser = await prisma.clientUser.findFirst({
    where: { userId, clientId },
  })
  return !!clientUser
}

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

export async function isClientAdmin(
  userId: string,
  clientId: string
): Promise<boolean> {
  const role = await getClientUserRole(userId, clientId)
  return role === "admin"
}

export async function updateClientUserRole(
  clientId: string,
  clientUserId: string,
  newRole: ClientRole,
  requesterId: string
): Promise<ServiceResult<ClientUserWithDetails>> {
  try {
    const requester = await prisma.user.findUnique({
      where: { id: requesterId },
    })

    if (!requester) {
      return { success: false, error: "Usuario solicitante no encontrado" }
    }

    const isSuperadmin = requester.role === "superadmin"
    const isRequesterAdmin = await isClientAdmin(requesterId, clientId)

    if (!isSuperadmin && !isRequesterAdmin) {
      return {
        success: false,
        error: "Solo los administradores pueden cambiar roles",
      }
    }

    const clientUser = await prisma.clientUser.findFirst({
      where: {
        id: clientUserId,
        clientId,
      },
      include: {
        user: true,
      },
    })

    if (!clientUser) {
      return { success: false, error: "Usuario no encontrado en este cliente" }
    }

    if (clientUser.userId === requesterId && newRole !== "admin" && !isSuperadmin) {
      return {
        success: false,
        error: "No puedes cambiar tu propio rol de administrador",
      }
    }

    if (newRole === "operator" && clientUser.role === "admin") {
      const adminCount = await countClientAdmins(clientId)

      if (adminCount <= 1) {
        return {
          success: false,
          error: "No se puede quitar el rol de administrador al último administrador",
        }
      }
    }

    const updated = await prisma.clientUser.update({
      where: { id: clientUserId },
      data: { role: newRole },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            isActive: true,
          },
        },
      },
    })

    return { success: true, data: updated }
  } catch (error) {
    console.error("Error al actualizar rol de usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al actualizar el rol",
    }
  }
}

export async function removeClientUser(
  clientId: string,
  clientUserId: string,
  requesterId: string
): Promise<ServiceResult> {
  try {
    const requester = await prisma.user.findUnique({
      where: { id: requesterId },
    })

    if (!requester) {
      return { success: false, error: "Usuario solicitante no encontrado" }
    }

    const isSuperadmin = requester.role === "superadmin"
    const isRequesterAdmin = await isClientAdmin(requesterId, clientId)

    if (!isSuperadmin && !isRequesterAdmin) {
      return {
        success: false,
        error: "Solo los administradores pueden eliminar usuarios",
      }
    }

    const clientUser = await prisma.clientUser.findFirst({
      where: {
        id: clientUserId,
        clientId,
      },
    })

    if (!clientUser) {
      return { success: false, error: "Usuario no encontrado en este cliente" }
    }

    if (clientUser.userId === requesterId && !isSuperadmin) {
      return {
        success: false,
        error: "No puedes eliminarte a ti mismo del cliente",
      }
    }

    if (clientUser.role === "admin") {
      const adminCount = await countClientAdmins(clientId)

      if (adminCount <= 1) {
        return {
          success: false,
          error: "No se puede eliminar al último administrador",
        }
      }
    }

    await prisma.clientUser.delete({
      where: { id: clientUserId },
    })

    return { success: true }
  } catch (error) {
    console.error("Error al eliminar usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al eliminar el usuario",
    }
  }
}

export async function countClientAdmins(clientId: string): Promise<number> {
  return prisma.clientUser.count({
    where: {
      clientId,
      role: "admin",
      OR: [
        { user: { role: null } },
        { user: { role: { not: "superadmin" } } },
      ],
    },
  })
}

export async function getClientWithUserCount(clientId: string) {
  return prisma.client.findUnique({
    where: { id: clientId },
    include: {
      _count: {
        select: { users: true },
      },
    },
  })
}
