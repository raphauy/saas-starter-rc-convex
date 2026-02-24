/**
 * Evolution API Schemas
 * Schemas de validación Zod para Evolution API v2
 */

import { z } from "zod"

// Schema para crear instancia
export const createInstanceSchema = z.object({
  instanceName: z.string().min(1, "Nombre de instancia requerido").max(50),
  token: z.string().optional(),
  integration: z
    .enum(["WHATSAPP-BAILEYS", "WHATSAPP-BUSINESS"])
    .default("WHATSAPP-BAILEYS"),
  qrcode: z.boolean().default(true),
  number: z.string().optional(),
  rejectCall: z.boolean().default(false),
  msgCall: z.string().optional(),
  groupsIgnore: z.boolean().default(true),
  alwaysOnline: z.boolean().default(false),
  readMessages: z.boolean().default(false),
  readStatus: z.boolean().default(false),
  syncFullHistory: z.boolean().default(false),
})

export type CreateInstanceData = z.infer<typeof createInstanceSchema>

// Schema para configurar webhook
export const setWebhookSchema = z.object({
  enabled: z.boolean(),
  url: z.string().url("URL de webhook inválida"),
  webhookByEvents: z.boolean().default(false),
  webhookBase64: z.boolean().default(false),
  events: z.array(z.string()).min(1, "Debe seleccionar al menos un evento"),
})

export type SetWebhookData = z.infer<typeof setWebhookSchema>

// Schema para settings
export const setSettingsSchema = z.object({
  rejectCall: z.boolean(),
  msgCall: z.string().default(""),
  groupsIgnore: z.boolean(),
  alwaysOnline: z.boolean(),
  readMessages: z.boolean(),
  readStatus: z.boolean(),
  syncFullHistory: z.boolean(),
})

export type SetSettingsData = z.infer<typeof setSettingsSchema>

// Schema para enviar mensaje de texto
export const sendTextSchema = z.object({
  number: z.string().min(1, "Número de destino requerido"),
  text: z.string().min(1, "Texto del mensaje requerido"),
  delay: z.number().optional(),
  linkPreview: z.boolean().default(true),
  mentionsEveryOne: z.boolean().default(false),
  mentioned: z.array(z.string()).optional(),
  quoted: z
    .object({
      key: z.object({ id: z.string() }),
      message: z.object({ conversation: z.string() }),
    })
    .optional(),
})

export type SendTextData = z.infer<typeof sendTextSchema>

// Schema para enviar media
export const sendMediaSchema = z.object({
  number: z.string().min(1, "Número de destino requerido"),
  mediatype: z.enum(["image", "video", "document"]),
  mimetype: z.string().min(1, "Mimetype requerido"),
  caption: z.string().default(""),
  media: z.string().min(1, "URL o base64 de media requerido"),
  fileName: z.string().optional(),
  delay: z.number().optional(),
  mentionsEveryOne: z.boolean().default(false),
  mentioned: z.array(z.string()).optional(),
  quoted: z
    .object({
      key: z.object({ id: z.string() }),
      message: z.object({ conversation: z.string() }),
    })
    .optional(),
})

export type SendMediaData = z.infer<typeof sendMediaSchema>

// Schema para enviar audio
export const sendAudioSchema = z.object({
  number: z.string().min(1, "Número de destino requerido"),
  audio: z.string().min(1, "URL o base64 de audio requerido"),
  delay: z.number().optional(),
  mentionsEveryOne: z.boolean().default(false),
  mentioned: z.array(z.string()).optional(),
  quoted: z
    .object({
      key: z.object({ id: z.string() }),
      message: z.object({ conversation: z.string() }),
    })
    .optional(),
})

export type SendAudioData = z.infer<typeof sendAudioSchema>

// Schema para presencia
export const setPresenceSchema = z.object({
  presence: z.enum(["available", "unavailable"]),
})

export type SetPresenceData = z.infer<typeof setPresenceSchema>
