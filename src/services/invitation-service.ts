import { prisma } from "@/lib/prisma"
import { z } from "zod"
import crypto from "crypto"
import {
  sendSuperadminInvitationEmail,
  generateInvitationAcceptUrl,
} from "./email-service"

export const createSuperadminInvitationSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  name: z.string().min(1, "El nombre es obligatorio"),
  invitedById: z.string().min(1, "ID del invitador requerido"),
  expiresInDays: z.number().min(1).max(30).default(7),
})

export const acceptInvitationSchema = z.object({
  token: z.string().min(1, "Token requerido"),
  userId: z.string().min(1, "ID de usuario requerido"),
})

export type CreateSuperadminInvitationInput = z.infer<
  typeof createSuperadminInvitationSchema
>
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>

export type ServiceResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

interface InvitationWithInviter {
  id: string
  email: string
  name: string | null
  token: string
  expiresAt: Date
  invitedById: string
  acceptedAt: Date | null
  createdAt: Date
  invitedBy: {
    id: string
    name: string | null
    email: string
  }
}

export async function createSuperadminInvitation(
  input: CreateSuperadminInvitationInput
): Promise<ServiceResult<{ invitation: InvitationWithInviter; emailSent: boolean }>> {
  try {
    const validatedInput = createSuperadminInvitationSchema.parse(input)

    const inviter = await prisma.user.findUnique({
      where: { id: validatedInput.invitedById },
    })

    if (!inviter) {
      return { success: false, error: "Usuario invitador no encontrado" }
    }

    if (inviter.role !== "superadmin") {
      return {
        success: false,
        error: "Solo los superadmins pueden enviar invitaciones",
      }
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: validatedInput.email },
    })

    if (existingUser && existingUser.role === "superadmin") {
      return { success: false, error: "Este usuario ya es superadmin" }
    }

    const existingInvitation = await prisma.superadminInvitation.findFirst({
      where: {
        email: validatedInput.email,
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

    const invitation = await prisma.superadminInvitation.create({
      data: {
        email: validatedInput.email,
        name: validatedInput.name,
        token,
        expiresAt,
        invitedById: validatedInput.invitedById,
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
    })

    const acceptUrl = generateInvitationAcceptUrl(token)
    const emailResult = await sendSuperadminInvitationEmail({
      to: validatedInput.email,
      inviterName: invitation.invitedBy.name || invitation.invitedBy.email,
      acceptUrl,
      expiresInDays: validatedInput.expiresInDays,
    })

    if (!emailResult.success) {
      await prisma.superadminInvitation.delete({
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
    console.error("Error al crear invitación de superadmin:", error)
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al crear la invitación",
    }
  }
}

export async function acceptSuperadminInvitation(input: AcceptInvitationInput): Promise<ServiceResult> {
  try {
    const validatedInput = acceptInvitationSchema.parse(input)

    const invitation = await prisma.superadminInvitation.findUnique({
      where: { token: validatedInput.token },
      include: {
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

    if (invitation.expiresAt < new Date()) {
      return { success: false, error: "La invitación ha expirado" }
    }

    if (invitation.acceptedAt) {
      return { success: false, error: "La invitación ya fue aceptada" }
    }

    const user = await prisma.user.findUnique({
      where: { id: validatedInput.userId },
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

    await prisma.$transaction(async (tx) => {
      await tx.superadminInvitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      })

      await tx.user.update({
        where: { id: validatedInput.userId },
        data: {
          role: "superadmin",
          ...(invitation.name && !user.name ? { name: invitation.name } : {}),
        },
      })
    })

    return { success: true }
  } catch (error: unknown) {
    console.error("Error al aceptar invitación de superadmin:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al aceptar la invitación",
    }
  }
}

export async function getPendingSuperadminInvitations() {
  return prisma.superadminInvitation.findMany({
    where: {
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

export async function cancelSuperadminInvitation(
  invitationId: string,
  userId: string
): Promise<ServiceResult> {
  try {
    const invitation = await prisma.superadminInvitation.findUnique({
      where: { id: invitationId },
    })

    if (!invitation) {
      return { success: false, error: "Invitación no encontrada" }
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

    if (!user || user.role !== "superadmin") {
      return {
        success: false,
        error: "No tienes permiso para cancelar esta invitación",
      }
    }

    await prisma.superadminInvitation.delete({
      where: { id: invitationId },
    })

    return { success: true }
  } catch (error: unknown) {
    console.error("Error al cancelar invitación de superadmin:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al cancelar la invitación",
    }
  }
}

export async function resendSuperadminInvitation(
  invitationId: string,
  userId: string
): Promise<ServiceResult<{ invitation: InvitationWithInviter; emailSent: boolean }>> {
  try {
    const invitation = await prisma.superadminInvitation.findUnique({
      where: { id: invitationId },
    })

    if (!invitation) {
      return { success: false, error: "Invitación no encontrada" }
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

    if (!user || user.role !== "superadmin") {
      return {
        success: false,
        error: "Solo los superadmins pueden reenviar invitaciones",
      }
    }

    const newToken = crypto.randomBytes(32).toString("hex")
    const newExpiresAt = new Date()
    newExpiresAt.setDate(newExpiresAt.getDate() + 7)

    const updatedInvitation = await prisma.superadminInvitation.update({
      where: { id: invitationId },
      data: {
        token: newToken,
        expiresAt: newExpiresAt,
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
    })

    const acceptUrl = generateInvitationAcceptUrl(newToken)
    const emailResult = await sendSuperadminInvitationEmail({
      to: invitation.email,
      inviterName:
        updatedInvitation.invitedBy.name || updatedInvitation.invitedBy.email,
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
    console.error("Error al reenviar invitación de superadmin:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al reenviar la invitación",
    }
  }
}

export async function getInvitationByToken(token: string) {
  return prisma.superadminInvitation.findUnique({
    where: { token },
    include: {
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
