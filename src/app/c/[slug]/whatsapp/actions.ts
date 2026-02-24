"use server"

import { requireClientMember } from "@/lib/client-auth"
import {
  getInstancesForClient,
  getWhatsappInstanceById,
} from "@/services/whatsapp-instance-service"

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function getWhatsappInstancesAction(
  slug: string
): Promise<ActionResult<unknown[]>> {
  try {
    const { client } = await requireClientMember(slug)
    const instances = await getInstancesForClient(client.id)
    return { success: true, data: instances }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al obtener instancias",
    }
  }
}

export async function getWhatsappInstanceAction(
  slug: string,
  instanceId: string
): Promise<ActionResult<unknown>> {
  try {
    await requireClientMember(slug)
    const instance = await getWhatsappInstanceById(instanceId)
    if (!instance) {
      return { success: false, error: "Instancia no encontrada" }
    }
    return { success: true, data: instance }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al obtener instancia",
    }
  }
}
