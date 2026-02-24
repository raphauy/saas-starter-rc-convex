"use server"

import { revalidatePath } from "next/cache"
import { requireClientAdmin } from "@/lib/client-auth"
import { updateClient } from "@/services/client-service"
import { z } from "zod"

const updateClientSettingsSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100, "Máximo 100 caracteres"),
  description: z.string().max(500, "Máximo 500 caracteres").optional(),
})

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function updateClientSettingsAction(
  clientId: string,
  slug: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const { client } = await requireClientAdmin(slug)

    if (client.id !== clientId) {
      return { success: false, error: "Cliente no encontrado" }
    }

    const data = {
      name: formData.get("name") as string,
      description: (formData.get("description") as string) || undefined,
    }

    const validated = updateClientSettingsSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    const imageValue = formData.get("image") as string | null
    const imageUpdate: { image?: string | null } = {}

    if (imageValue !== null) {
      if (imageValue === "") {
        imageUpdate.image = null
      } else {
        imageUpdate.image = imageValue
      }
    }

    await updateClient(clientId, {
      name: validated.data.name,
      description: validated.data.description,
      ...imageUpdate,
    })

    revalidatePath(`/c/${slug}`)
    revalidatePath(`/c/${slug}/settings`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al actualizar configuración",
    }
  }
}
