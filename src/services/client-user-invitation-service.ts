import { prisma } from "@/lib/prisma"
import { z } from "zod"
import crypto from "crypto"
import {
  sendClientUserInvitationEmail,
  generateClientInvitationAcceptUrl,
} from "./email-service"
import type { ClientRole } from "@prisma/client"

export const createClientUserInvitationSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  name: z.string().min(1, "El nombre es obligatorio").optional(),
  role: z.enum(["admin", "operator"]).default("operator"),
  clientId: z.string().min(1, "ID de cliente requerido"),
  invitedById: z.string().min(1, "ID del invitador requerido"),
  expiresInDays: z.number().min(1).max(30).default(7),
})

export const acceptClientInvitationSchema = z.object({
  token: z.string().min(1, "Token requerido"),
  userId: z.string().min(1, "ID de usuario requerido"),
})

export type CreateClientUserInvitationInput = z.infer<
  typeof createClientUserInvitationSchema
>
export type AcceptClientInvitationInput = z.infer<typeof acceptClientInvitationSchema>

export type ServiceResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

interface InvitationWithDetails {
  id: string
  email: string
  name: string | null
  token: string
  role: ClientRole
  expiresAt: Date
  acceptedAt: Date | null
  createdAt: Date
  client: {
    id: string
    name: string
    slug: string
  }
  invitedBy: {
    id: string
    name: string | null
    email: string
  }
}

async function isClientAdmin(userId: string, clientId: string): Promise<boolean> {
  const clientUser = await prisma.clientUser.findUnique({
    where: {
      userId_clientId: { userId, clientId },
    },
  })
  return clientUser?.role === "admin"
}

export async function createClientUserInvitation(
  input: CreateClientUserInvitationInput
): Promise<ServiceResult<{ invitation: InvitationWithDetails; emailSent: boolean }>> {
  try {
    const validatedInput = createClientUserInvitationSchema.parse(input)

    const client = await prisma.client.findUnique({
      where: { id: validatedInput.clientId },
      select: { id: true, name: true, slug: true, isActive: true },
    })

    if (!client) {
      return { success: false, error: "Cliente no encontrado" }
    }

    if (!client.isActive) {
      return { success: false, error: "El cliente no está activo" }
    }

    const inviter = await prisma.user.findUnique({
      where: { id: validatedInput.invitedById },
    })

    if (!inviter) {
      return { success: false, error: "Usuario invitador no encontrado" }
    }

    const isSuperadmin = inviter.role === "superadmin"
    const isAdmin = await isClientAdmin(validatedInput.invitedById, validatedInput.clientId)

    if (!isSuperadmin && !isAdmin) {
      return {
        success: false,
        error: "Solo los administradores pueden enviar invitaciones",
      }
    }

    const existingClientUser = await prisma.clientUser.findFirst({
      where: {
        user: { email: validatedInput.email },
        clientId: validatedInput.clientId,
      },
    })

    if (existingClientUser) {
      return { success: false, error: "Este usuario ya pertenece al cliente" }
    }

    const existingInvitation = await prisma.clientUserInvitation.findFirst({
      where: {
        email: validatedInput.email,
        clientId: validatedInput.clientId,
        acceptedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
    })

    if (existingInvitation) {
      return {
        success: false,
        error: "Ya existe una invitación pendiente para este correo electrónico",
      }
    }

    const token = crypto.randomBytes(32).toString("hex")

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + validatedInput.expiresInDays)

    const invitation = await prisma.clientUserInvitation.create({
      data: {
        email: validatedInput.email,
        name: validatedInput.name,
        role: validatedInput.role,
        token,
        expiresAt,
        clientId: validatedInput.clientId,
        invitedById: validatedInput.invitedById,
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    const acceptUrl = generateClientInvitationAcceptUrl(token)
    const emailResult = await sendClientUserInvitationEmail({
      to: validatedInput.email,
      inviterName: invitation.invitedBy.name || invitation.invitedBy.email,
      clientName: invitation.client.name,
      clientImage: invitation.client.image,
      role: validatedInput.role,
      acceptUrl,
      expiresInDays: validatedInput.expiresInDays,
    })

    if (!emailResult.success) {
      await prisma.clientUserInvitation.delete({
        where: { id: invitation.id },
      })

      return {
        success: false,
        error: `Se creó la invitación pero falló el envío del correo: ${emailResult.error}`,
      }
    }

    return {
      success: true,
      data: {
        invitation,
        emailSent: true,
      },
    }
  } catch (error: unknown) {
    console.error("Error al crear invitación de usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al crear la invitación",
    }
  }
}

export async function acceptClientUserInvitation(
  input: AcceptClientInvitationInput
): Promise<ServiceResult<{ clientSlug: string }>> {
  try {
    const validatedInput = acceptClientInvitationSchema.parse(input)

    const invitation = await prisma.clientUserInvitation.findUnique({
      where: { token: validatedInput.token },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    if (!invitation) {
      return { success: false, error: "Invitación no encontrada" }
    }

    if (!invitation.client.isActive) {
      return { success: false, error: "El cliente ya no está activo" }
    }

    if (invitation.expiresAt < new Date()) {
      return { success: false, error: "La invitación ha expirado" }
    }

    if (invitation.acceptedAt) {
      return { success: false, error: "La invitación ya fue aceptada" }
    }

    const user = await prisma.user.findUnique({
      where: { id: validatedInput.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    })

    if (!user) {
      return { success: false, error: "Usuario no encontrado" }
    }

    if (user.email !== invitation.email) {
      return {
        success: false,
        error: "El correo electrónico no coincide con la invitación",
      }
    }

    // Superadmins have automatic access, just mark as accepted
    if (user.role === "superadmin") {
      await prisma.clientUserInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      })

      if (invitation.name && !user.name) {
        await prisma.user.update({
          where: { id: validatedInput.userId },
          data: { name: invitation.name },
        })
      }

      return {
        success: true,
        data: { clientSlug: invitation.client.slug },
      }
    }

    const existingClientUser = await prisma.clientUser.findUnique({
      where: {
        userId_clientId: {
          userId: validatedInput.userId,
          clientId: invitation.clientId,
        },
      },
    })

    if (existingClientUser) {
      await prisma.clientUserInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      })

      return {
        success: true,
        data: { clientSlug: invitation.client.slug },
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.clientUserInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      })

      await tx.clientUser.create({
        data: {
          userId: validatedInput.userId,
          clientId: invitation.clientId,
          role: invitation.role,
        },
      })

      if (invitation.name && !user.name) {
        await tx.user.update({
          where: { id: validatedInput.userId },
          data: { name: invitation.name },
        })
      }
    })

    return {
      success: true,
      data: { clientSlug: invitation.client.slug },
    }
  } catch (error: unknown) {
    console.error("Error al aceptar invitación de usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al aceptar la invitación",
    }
  }
}

export async function getPendingClientUserInvitations(clientId: string) {
  return prisma.clientUserInvitation.findMany({
    where: {
      clientId,
      acceptedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      invitedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  })
}

export async function cancelClientUserInvitation(
  invitationId: string,
  userId: string,
  clientId: string
): Promise<ServiceResult> {
  try {
    const invitation = await prisma.clientUserInvitation.findUnique({
      where: { id: invitationId },
    })

    if (!invitation) {
      return { success: false, error: "Invitación no encontrada" }
    }

    if (invitation.clientId !== clientId) {
      return { success: false, error: "La invitación no pertenece a este cliente" }
    }

    if (invitation.acceptedAt) {
      return {
        success: false,
        error: "No se puede cancelar una invitación ya aceptada",
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return { success: false, error: "Usuario no encontrado" }
    }

    const isSuperadmin = user.role === "superadmin"
    const isAdmin = await isClientAdmin(userId, clientId)

    if (!isSuperadmin && !isAdmin) {
      return {
        success: false,
        error: "No tienes permiso para cancelar esta invitación",
      }
    }

    await prisma.clientUserInvitation.delete({
      where: { id: invitationId },
    })

    return { success: true }
  } catch (error: unknown) {
    console.error("Error al cancelar invitación de usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al cancelar la invitación",
    }
  }
}

export async function resendClientUserInvitation(
  invitationId: string,
  userId: string,
  clientId: string
): Promise<ServiceResult<{ invitation: InvitationWithDetails; emailSent: boolean }>> {
  try {
    const invitation = await prisma.clientUserInvitation.findUnique({
      where: { id: invitationId },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    })

    if (!invitation) {
      return { success: false, error: "Invitación no encontrada" }
    }

    if (invitation.clientId !== clientId) {
      return { success: false, error: "La invitación no pertenece a este cliente" }
    }

    if (invitation.acceptedAt) {
      return {
        success: false,
        error: "No se puede reenviar una invitación ya aceptada",
      }
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return { success: false, error: "Usuario no encontrado" }
    }

    const isSuperadmin = user.role === "superadmin"
    const isAdmin = await isClientAdmin(userId, clientId)

    if (!isSuperadmin && !isAdmin) {
      return {
        success: false,
        error: "Solo los administradores pueden reenviar invitaciones",
      }
    }

    const newToken = crypto.randomBytes(32).toString("hex")
    const newExpiresAt = new Date()
    newExpiresAt.setDate(newExpiresAt.getDate() + 7)

    const updatedInvitation = await prisma.clientUserInvitation.update({
      where: { id: invitationId },
      data: {
        token: newToken,
        expiresAt: newExpiresAt,
      },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            slug: true,
            image: true,
          },
        },
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    const acceptUrl = generateClientInvitationAcceptUrl(newToken)
    const emailResult = await sendClientUserInvitationEmail({
      to: invitation.email,
      inviterName:
        updatedInvitation.invitedBy.name || updatedInvitation.invitedBy.email,
      clientName: updatedInvitation.client.name,
      clientImage: updatedInvitation.client.image,
      role: updatedInvitation.role,
      acceptUrl,
      expiresInDays: 7,
    })

    if (!emailResult.success) {
      return {
        success: false,
        error: `Se actualizó la invitación pero falló el reenvío del correo: ${emailResult.error}`,
      }
    }

    return {
      success: true,
      data: {
        invitation: updatedInvitation,
        emailSent: true,
      },
    }
  } catch (error: unknown) {
    console.error("Error al reenviar invitación de usuario de cliente:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al reenviar la invitación",
    }
  }
}

export async function getClientInvitationByToken(token: string) {
  return prisma.clientUserInvitation.findUnique({
    where: { token },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
        },
      },
      invitedBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  })
}
