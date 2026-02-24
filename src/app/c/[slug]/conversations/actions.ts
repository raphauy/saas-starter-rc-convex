'use server'

import { revalidatePath } from 'next/cache'
import { requireClientMember } from '@/lib/client-auth'
import {
  getConversations,
  getConversationWithMessages,
} from '@/services/conversation-service'
import {
  getMessages,
  createManualMessage,
} from '@/services/message-service'

type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function getConversationsAction(
  slug: string,
  filters?: { status?: 'ACTIVE' | 'ARCHIVED'; search?: string },
  pagination?: { limit?: number; cursor?: string }
): Promise<ActionResult<unknown>> {
  try {
    const { client } = await requireClientMember(slug)
    const result = await getConversations(client.id, filters, pagination)
    return { success: true, data: result }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cargar conversaciones',
    }
  }
}

export async function getConversationAction(
  slug: string,
  conversationId: string
): Promise<ActionResult<unknown>> {
  try {
    const { client } = await requireClientMember(slug)
    const conversation = await getConversationWithMessages(conversationId, client.id)
    if (!conversation) {
      return { success: false, error: 'Conversacion no encontrada' }
    }
    return { success: true, data: conversation }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cargar conversacion',
    }
  }
}

export async function getMessagesAction(
  slug: string,
  conversationId: string
): Promise<ActionResult<unknown>> {
  try {
    await requireClientMember(slug)
    const messages = await getMessages(conversationId)
    return { success: true, data: messages }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cargar mensajes',
    }
  }
}

export async function sendMessageAction(
  slug: string,
  conversationId: string,
  content: string
): Promise<ActionResult> {
  try {
    const { session } = await requireClientMember(slug)
    await createManualMessage({
      conversationId,
      userId: session.user.id,
      userName: session.user.name || session.user.email || 'Usuario',
      userImage: session.user.image || undefined,
      parts: [{ type: 'TEXT' as const, content: { text: content } }],
    })
    revalidatePath(`/c/${slug}/conversations/${conversationId}`)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al enviar mensaje',
    }
  }
}
