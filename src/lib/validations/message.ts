import { z } from 'zod'

export const textPartContentSchema = z.object({
  text: z.string().min(1),
})

export const filePartContentSchema = z.object({
  caption: z.string().optional(),
  duration: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  waveform: z.array(z.number()).optional(),
})

export const createMessagePartSchema = z.object({
  type: z.enum(['text', 'image', 'audio', 'video', 'document', 'sticker', 'location', 'contact', 'reaction']),
  content: z.union([
    textPartContentSchema,
    filePartContentSchema,
    z.record(z.string(), z.unknown()),
  ]),
  order: z.number().int().min(0).default(0),
  fileUrl: z.string().url().optional(),
  fileName: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
  mimeType: z.string().optional(),
})

export const createMessageSchema = z.object({
  conversationId: z.string(),
  role: z.enum(['user', 'assistant', 'system']),
  type: z.enum(['text', 'image', 'audio', 'video', 'document', 'sticker', 'location', 'contact', 'reaction']),
  evolutionMessageId: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  parts: z.array(createMessagePartSchema).min(1),
})

export const messagePaginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(50),
  cursor: z.string().optional(),
})

export const sendManualMessageSchema = z.object({
  text: z.string().min(1, 'El mensaje no puede estar vacío').max(4096),
})

export const sendFileMessageSchema = z.object({
  caption: z.string().max(1024).optional(),
  fileUrl: z.string().url(),
  fileName: z.string(),
  fileSize: z.number().int().positive(),
  mimeType: z.string(),
  type: z.enum(['IMAGE', 'AUDIO', 'VIDEO', 'DOCUMENT']),
})

export const sendAudioMessageSchema = z.object({
  duration: z.number().positive(),
})

export type CreateMessagePartInput = z.infer<typeof createMessagePartSchema>
export type CreateMessageInput = z.infer<typeof createMessageSchema>
export type MessagePaginationInput = z.infer<typeof messagePaginationSchema>
export type SendManualMessageInput = z.infer<typeof sendManualMessageSchema>
export type SendFileMessageInput = z.infer<typeof sendFileMessageSchema>
export type SendAudioMessageInput = z.infer<typeof sendAudioMessageSchema>
export type TextPartContent = z.infer<typeof textPartContentSchema>
export type FilePartContent = z.infer<typeof filePartContentSchema>
