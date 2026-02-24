"use server"

import { revalidatePath } from "next/cache"
import {
  updateUser,
  setSuperadminRole,
  toggleUserStatus,
  deleteUser,
} from "@/services/user-service"
import {
  createSuperadminInvitation,
  cancelSuperadminInvitation,
  resendSuperadminInvitation,
} from "@/services/invitation-service"
import { updateUserSchema } from "@/lib/validations/user"
import { auth } from "@/lib/auth"

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function inviteSuperadminAction(
  formData: FormData
): Promise<ActionResult<{ invitationId: string }>> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "No autenticado" }
    }

    const email = formData.get("email") as string
    const name = formData.get("name") as string

    if (!name) {
      return { success: false, error: "Nombre requerido" }
    }

    if (!email) {
      return { success: false, error: "Email requerido" }
    }

    const result = await createSuperadminInvitation({
      email,
      name,
      invitedById: session.user.id,
      expiresInDays: 7,
    })

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath("/admin/users")

    return { success: true, data: { invitationId: result.data?.invitation.id ?? "" } }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al enviar invitación",
    }
  }
}

export async function cancelInvitationAction(
  invitationId: string
): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "No autenticado" }
    }

    const result = await cancelSuperadminInvitation(
      invitationId,
      session.user.id
    )

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al cancelar invitación",
    }
  }
}

export async function resendInvitationAction(
  invitationId: string
): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "No autenticado" }
    }

    const result = await resendSuperadminInvitation(
      invitationId,
      session.user.id
    )

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al reenviar invitación",
    }
  }
}

export async function updateUserAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const data: Record<string, unknown> = {}

    const email = formData.get("email")
    const name = formData.get("name")

    if (email) data.email = email
    if (name !== null) data.name = name || null

    const validated = updateUserSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    await updateUser(id, {
      email: validated.data.email,
      name: validated.data.name ?? undefined,
    })
    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { success: false, error: "Ya existe un usuario con ese email" }
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al actualizar usuario",
    }
  }
}

export async function revokeSuperadminAction(
  id: string
): Promise<ActionResult> {
  try {
    await setSuperadminRole(id, false)
    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al revocar acceso superadmin",
    }
  }
}

export async function grantSuperadminAction(
  id: string
): Promise<ActionResult> {
  try {
    await setSuperadminRole(id, true)
    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al otorgar acceso superadmin",
    }
  }
}

export async function toggleUserStatusAction(
  id: string
): Promise<ActionResult> {
  try {
    await toggleUserStatus(id)
    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al cambiar estado del usuario",
    }
  }
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return { success: false, error: "No autenticado" }
    }

    if (session.user.id === id) {
      return { success: false, error: "No puedes eliminar tu propia cuenta" }
    }

    await deleteUser(id)
    revalidatePath("/admin/users")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al eliminar usuario",
    }
  }
}
