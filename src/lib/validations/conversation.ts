import { z } from 'zod'
import { ConversationStatus } from '@prisma/client'

export const conversationFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.nativeEnum(ConversationStatus).optional(),
  whatsappInstanceId: z.string().cuid().optional(),
})

export const conversationPaginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(50).default(20),
  cursor: z.string().cuid().optional(),
})

export const updateConversationSchema = z.object({
  status: z.nativeEnum(ConversationStatus).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const getOrCreateConversationSchema = z.object({
  clientId: z.string().cuid(),
  contactId: z.string().cuid(),
  whatsappInstanceId: z.string().cuid(),
})

export type ConversationFiltersInput = z.infer<typeof conversationFiltersSchema>
export type ConversationPaginationInput = z.infer<typeof conversationPaginationSchema>
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>
export type GetOrCreateConversationInput = z.infer<typeof getOrCreateConversationSchema>
