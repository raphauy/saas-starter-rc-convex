"use server"

import { revalidatePath } from "next/cache"
import {
  createClient,
  updateClient,
  deleteClient,
  toggleClientStatus,
} from "@/services/client-service"
import {
  createClientSchema,
  updateClientSchema,
} from "@/lib/validations/client"
import { getEvolutionServers } from "@/services/evolution-server-service"
import { auth } from "@/lib/auth"

export type ActionResult<T = void> =
  | { success: true; data?: T; message?: string }
  | { success: false; error: string }

export async function createClientAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const data = {
      name: formData.get("name") as string,
      slug: formData.get("slug") as string,
      description: formData.get("description") as string || undefined,
      image: formData.get("image") as string || undefined,
      evolutionServerId: formData.get("evolutionServerId") as string || undefined,
    }

    const validated = createClientSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    const client = await createClient({
      name: validated.data.name,
      slug: validated.data.slug,
      description: validated.data.description,
      image: validated.data.image,
      evolutionServerId: validated.data.evolutionServerId,
    })
    revalidatePath("/admin/clients")

    return { success: true, data: { id: client.id } }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { success: false, error: "Ya existe un cliente con ese slug" }
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al crear cliente",
    }
  }
}

export async function updateClientAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const data: Record<string, unknown> = {}

    const name = formData.get("name")
    const slug = formData.get("slug")
    const description = formData.get("description")
    const image = formData.get("image")
    const evolutionServerId = formData.get("evolutionServerId")

    if (name) data.name = name
    if (slug) data.slug = slug
    if (description !== null) data.description = description || null
    if (image !== null) data.image = image || null
    if (evolutionServerId !== null) data.evolutionServerId = evolutionServerId || null

    const validated = updateClientSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    await updateClient(id, {
      name: validated.data.name,
      slug: validated.data.slug,
      description: validated.data.description ?? undefined,
      image: validated.data.image ?? undefined,
      evolutionServerId: validated.data.evolutionServerId ?? undefined,
    })
    revalidatePath("/admin/clients")
    revalidatePath(`/admin/clients/${id}`)

    return { success: true }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { success: false, error: "Ya existe un cliente con ese slug" }
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al actualizar cliente",
    }
  }
}

export async function toggleClientStatusAction(
  id: string
): Promise<ActionResult> {
  try {
    await toggleClientStatus(id)
    revalidatePath("/admin/clients")
    revalidatePath(`/admin/clients/${id}`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al cambiar estado del cliente",
    }
  }
}

export async function getActiveEvolutionServersAction() {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "superadmin") {
      return { success: false as const, error: "No autorizado", servers: [] }
    }

    const servers = await getEvolutionServers(false)
    return { success: true as const, servers }
  } catch (error) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Error obteniendo servidores",
      servers: [],
    }
  }
}

export async function deleteClientAction(
  id: string
): Promise<ActionResult<{ name: string }>> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== "superadmin") {
      return { success: false, error: "No autorizado" }
    }

    const result = await deleteClient(id)
    revalidatePath("/admin/clients")

    return {
      success: true,
      data: { name: result.name },
      message: `Cliente "${result.name}" eliminado correctamente`,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al eliminar cliente",
    }
  }
}
