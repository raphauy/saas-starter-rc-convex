'use server'

import { auth } from '@/lib/auth'
import { sendTimeLimitSchema, messageDelaySchema, maxCampaignContactsSchema } from '@/lib/validations/system-config'
import {
  getSendTimeLimit,
  updateSendTimeLimit,
  getMessageDelay,
  updateMessageDelay,
  getMaxCampaignContacts,
  updateMaxCampaignContacts,
  type SendTimeLimitConfig,
  type MessageDelayConfig,
} from '@/services/system-config-service'

type ActionResult<T = void> = { success: true; data?: T } | { success: false; error: string }

export async function getSendTimeLimitAction(): Promise<ActionResult<SendTimeLimitConfig>> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const config = await getSendTimeLimit()
    return { success: true, data: config }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener configuración',
    }
  }
}

export async function updateSendTimeLimitAction(
  data: unknown
): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const validated = sendTimeLimitSchema.safeParse(data)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0]?.message || 'Datos inválidos' }
    }

    await updateSendTimeLimit(validated.data)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar configuración',
    }
  }
}

export async function getMessageDelayAction(): Promise<ActionResult<MessageDelayConfig>> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const config = await getMessageDelay()
    return { success: true, data: config }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener configuración',
    }
  }
}

export async function updateMessageDelayAction(
  data: unknown
): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const validated = messageDelaySchema.safeParse(data)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0]?.message || 'Datos inválidos' }
    }

    await updateMessageDelay(validated.data)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar configuración',
    }
  }
}

export async function getMaxCampaignContactsAction(): Promise<ActionResult<number>> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const value = await getMaxCampaignContacts()
    return { success: true, data: value }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener configuración',
    }
  }
}

export async function updateMaxCampaignContactsAction(
  data: unknown
): Promise<ActionResult> {
  try {
    const session = await auth()
    if (!session?.user || session.user.role !== 'superadmin') {
      return { success: false, error: 'No autorizado' }
    }

    const validated = maxCampaignContactsSchema.safeParse(data)
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0]?.message || 'Datos inválidos' }
    }

    await updateMaxCampaignContacts(validated.data)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar configuración',
    }
  }
}
