"use server"

import { revalidatePath } from "next/cache"
import { acceptClientUserInvitation } from "@/services/client-user-invitation-service"

interface AcceptClientInvitationInput {
  token: string
  userId: string
}

type ActionResult =
  | { success: true; message?: string }
  | { success: false; error: string }

export async function acceptClientInvitationAction(
  input: AcceptClientInvitationInput
): Promise<ActionResult> {
  try {
    const result = await acceptClientUserInvitation({
      token: input.token,
      userId: input.userId,
    })

    if (!result.success) {
      return { success: false, error: result.error }
    }

    if (result.data?.clientSlug) {
      revalidatePath(`/c/${result.data.clientSlug}`)
      revalidatePath(`/c/${result.data.clientSlug}/users`)
    }

    return {
      success: true,
      message: "Invitación aceptada exitosamente",
    }
  } catch (error: unknown) {
    console.error("Error accepting client invitation:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al aceptar la invitación",
    }
  }
}
