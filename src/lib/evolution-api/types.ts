/**
 * Evolution API Types
 * Tipos e interfaces TypeScript para la librería Evolution API v2
 */

// Configuración del cliente Evolution API
export interface EvolutionApiConfig {
  baseUrl: string
  apiKey: string
}

// Resultado genérico para todas las operaciones
export type EvolutionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string }

// Información del servidor
export interface ServerInfo {
  status: number
  message: string
  version: string
  swagger: string
  manager: string
  documentation: string
}

// Estados de conexión
export type ConnectionState = "open" | "close" | "connecting"

// Estados de presencia
export type PresenceState = "available" | "unavailable"

// Información de instancia
export interface InstanceInfo {
  // La API puede devolver 'name' o 'instanceName' dependiendo del endpoint
  instanceName?: string
  name?: string
  instanceId?: string
  id?: string
  owner?: string
  ownerJid?: string // Formato: "59892045358@s.whatsapp.net"
  number?: string | null
  phoneNumber?: string
  profileName?: string
  profilePictureUrl?: string
  profilePicUrl?: string
  profileStatus?: string
  status?: ConnectionState
  connectionStatus?: string
  serverUrl?: string
  apikey?: string
  token?: string
  integration?: string
  webhookUrl?: string
}

// Respuesta de creación de instancia
export interface CreateInstanceResponse {
  instance: {
    instanceName: string
    instanceId: string
    status: string
  }
  hash?: {
    apikey: string
  }
  qrcode?: {
    code: string
    base64: string
  }
  settings?: Record<string, boolean>
}

// Estado de conexión
export interface ConnectionStateResponse {
  instance: {
    instanceName: string
    state: ConnectionState
  }
}

// Respuesta de operación exitosa
export interface SuccessResponse {
  status: string
  error: boolean
  response: {
    message: string
  }
}

// Configuración de webhook
export interface WebhookConfig {
  enabled: boolean
  url: string
  webhookByEvents: boolean
  webhookBase64: boolean
  events: WebhookEvent[]
}

// Eventos de webhook disponibles
export type WebhookEvent =
  | "APPLICATION_STARTUP"
  | "QRCODE_UPDATED"
  | "MESSAGES_SET"
  | "MESSAGES_UPSERT"
  | "MESSAGES_UPDATE"
  | "MESSAGES_DELETE"
  | "SEND_MESSAGE"
  | "CONTACTS_SET"
  | "CONTACTS_UPSERT"
  | "CONTACTS_UPDATE"
  | "PRESENCE_UPDATE"
  | "CHATS_SET"
  | "CHATS_UPSERT"
  | "CHATS_UPDATE"
  | "CHATS_DELETE"
  | "GROUPS_UPSERT"
  | "GROUP_UPDATE"
  | "GROUP_PARTICIPANTS_UPDATE"
  | "CONNECTION_UPDATE"
  | "CALL"
  | "NEW_JWT_TOKEN"

// Settings de instancia
export interface InstanceSettings {
  rejectCall: boolean
  msgCall: string
  groupsIgnore: boolean
  alwaysOnline: boolean
  readMessages: boolean
  readStatus: boolean
  syncFullHistory: boolean
}

// Tipos de media
export type MediaType = "image" | "video" | "document"

// Respuesta de mensaje enviado
export interface SendMessageResponse {
  key: {
    remoteJid: string
    fromMe: boolean
    id: string
  }
  message: Record<string, unknown>
  messageTimestamp: string
  status: "PENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED"
}

// Mensaje citado (reply)
export interface QuotedMessage {
  key: {
    id: string
  }
  message: {
    conversation: string
  }
}
