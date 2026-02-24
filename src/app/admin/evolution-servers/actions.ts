"use server"

import { revalidatePath } from "next/cache"
import {
  createEvolutionServer,
  updateEvolutionServer,
  deleteEvolutionServer,
  testEvolutionServerConnection,
  testEvolutionServerCredentials,
} from "@/services/evolution-server-service"
import {
  createEvolutionServerSchema,
  updateEvolutionServerSchema,
} from "@/lib/validations/evolution-server"

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function createServerAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const data = {
      name: formData.get("name") as string,
      url: formData.get("url") as string,
      apiKey: formData.get("apiKey") as string,
      allowedIps: formData.get("allowedIps") as string | null,
    }

    const validated = createEvolutionServerSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    const server = await createEvolutionServer(validated.data)
    revalidatePath("/admin/evolution-servers")

    return { success: true, data: { id: server.id } }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { success: false, error: "Ya existe un servidor con ese nombre" }
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al crear servidor",
    }
  }
}

export async function updateServerAction(
  id: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const data: Record<string, unknown> = {}

    const name = formData.get("name")
    const url = formData.get("url")
    const apiKey = formData.get("apiKey")
    const allowedIps = formData.get("allowedIps")

    if (name) data.name = name
    if (url) data.url = url
    if (apiKey) data.apiKey = apiKey
    if (allowedIps !== null) data.allowedIps = allowedIps || null

    const validated = updateEvolutionServerSchema.safeParse(data)

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues[0]?.message || "Datos inválidos",
      }
    }

    await updateEvolutionServer(id, validated.data)
    revalidatePath("/admin/evolution-servers")
    revalidatePath(`/admin/evolution-servers/${id}`)

    return { success: true }
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return { success: false, error: "Ya existe un servidor con ese nombre" }
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al actualizar servidor",
    }
  }
}

export async function deleteServerAction(id: string): Promise<ActionResult> {
  try {
    await deleteEvolutionServer(id)
    revalidatePath("/admin/evolution-servers")

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error al eliminar servidor",
    }
  }
}

export async function testConnectionAction(
  id: string
): Promise<ActionResult<{ version?: string }>> {
  try {
    const result = await testEvolutionServerConnection(id)

    if (result.success) {
      return { success: true, data: { version: result.data.version } }
    }

    return { success: false, error: result.error }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al probar conexión",
    }
  }
}

export async function toggleServerStatusAction(
  id: string,
  isActive: boolean
): Promise<ActionResult> {
  try {
    await updateEvolutionServer(id, { isActive })
    revalidatePath("/admin/evolution-servers")
    revalidatePath(`/admin/evolution-servers/${id}`)

    return { success: true }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al cambiar estado del servidor",
    }
  }
}

export async function testCredentialsAction(
  url: string,
  apiKey: string
): Promise<ActionResult<{ version?: string }>> {
  try {
    if (!url || !apiKey) {
      return { success: false, error: "URL y API Key son requeridos" }
    }

    const result = await testEvolutionServerCredentials(url, apiKey)

    if (result.success) {
      return { success: true, data: { version: result.data.version } }
    }

    const error = result.error || ""
    if (error.includes("ECONNREFUSED") || error.includes("ENOTFOUND")) {
      return { success: false, error: "No se puede conectar al servidor. Verifica la URL." }
    }
    if (error.includes("401") || error.includes("Unauthorized")) {
      return { success: false, error: "API Key inválido" }
    }

    return { success: false, error: result.error || "Error de conexión" }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error al probar conexión",
    }
  }
}
