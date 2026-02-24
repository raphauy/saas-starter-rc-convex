"use server"

import { revalidatePath } from "next/cache"
import { acceptSuperadminInvitation } from "@/services/invitation-service"

interface AcceptInvitationInput {
  token: string
  userId: string
}

type ActionResult =
  | { success: true; message?: string }
  | { success: false; error: string }

export async function acceptInvitationAction(
  input: AcceptInvitationInput
): Promise<ActionResult> {
  try {
    const result = await acceptSuperadminInvitation({
      token: input.token,
      userId: input.userId,
    })

    if (!result.success) {
      return { success: false, error: result.error }
    }

    revalidatePath("/admin")
    revalidatePath("/admin/users")

    return {
      success: true,
      message: "Invitación aceptada exitosamente",
    }
  } catch (error: unknown) {
    console.error("Error accepting invitation:", error)
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al aceptar la invitación",
    }
  }
}
