import { z } from 'zod'

export const conversationFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.enum(['active', 'archived', 'closed']).optional(),
  whatsappInstanceId: z.string().optional(),
})

export const conversationPaginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(50).default(20),
  cursor: z.string().optional(),
})

export const updateConversationSchema = z.object({
  status: z.enum(['active', 'archived', 'closed']).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const getOrCreateConversationSchema = z.object({
  clientId: z.string(),
  contactId: z.string(),
  whatsappInstanceId: z.string(),
})

export type ConversationFiltersInput = z.infer<typeof conversationFiltersSchema>
export type ConversationPaginationInput = z.infer<typeof conversationPaginationSchema>
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>
export type GetOrCreateConversationInput = z.infer<typeof getOrCreateConversationSchema>
