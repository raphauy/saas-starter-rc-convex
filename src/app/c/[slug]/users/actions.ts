"use server"

import { revalidatePath } from "next/cache"
import { requireClientAdmin } from "@/lib/client-auth"
import {
  createClientUserInvitation,
  cancelClientUserInvitation,
} from "@/services/client-user-invitation-service"
import {
  updateClientUserRole,
  removeClientUser,
} from "@/services/client-user-service"

type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function inviteClientUserAction(
  slug: string,
  formData: FormData
): Promise<ActionResult<{ invitationId: string }>> {
  try {
    const { session, client } = await requireClientAdmin(slug)

    const email = formData.get("email") as string
    const name = formData.get("name") as string | null
    const role = formData.get("role") as "admin" | "operator"

    const result = await createClientUserInvitation({
      email,
      name: name || undefined,
      role: role || "operator",
      clientId: client.id,
      invitedById: session.user.id,
      expiresInDays: 7,
    })

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath(`/c/${slug}/users`)

    return { success: true, data: { invitationId: result.data?.invitation.id ?? "" } }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar invitación",
    }
  }
}

export async function cancelClientInvitationAction(
  slug: string,
  invitationId: string
): Promise<ActionResult> {
  try {
    const { session, client } = await requireClientAdmin(slug)

    const result = await cancelClientUserInvitation(
      invitationId,
      session.user.id,
      client.id
    )

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath(`/c/${slug}/users`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al cancelar invitación",
    }
  }
}

export async function updateClientUserRoleAction(
  slug: string,
  clientUserId: string,
  newRole: "admin" | "operator"
): Promise<ActionResult> {
  try {
    const { session, client } = await requireClientAdmin(slug)

    const result = await updateClientUserRole(
      client.id,
      clientUserId,
      newRole,
      session.user.id
    )

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath(`/c/${slug}/users`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al actualizar rol",
    }
  }
}

export async function removeClientUserAction(
  slug: string,
  clientUserId: string
): Promise<ActionResult> {
  try {
    const { session, client } = await requireClientAdmin(slug)

    const result = await removeClientUser(
      client.id,
      clientUserId,
      session.user.id
    )

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath(`/c/${slug}/users`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al eliminar usuario",
    }
  }
}
