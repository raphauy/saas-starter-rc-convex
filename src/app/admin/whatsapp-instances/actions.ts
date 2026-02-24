"use server"

import { getInstanceStatusById } from "@/services/whatsapp-instance-service"

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function getInstanceStatusAction(
  instanceId: string
): Promise<ActionResult<{ state: string; isConnected: boolean }>> {
  try {
    const status = await getInstanceStatusById(instanceId)
    return { success: true, data: status }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al obtener estado",
    }
  }
}
