/**
 * Evolution API Library
 * Librería TypeScript para interactuar con Evolution API v2
 *
 * @see https://doc.evolution-api.com/v2
 */

// Types
export type {
  EvolutionApiConfig,
  EvolutionResult,
  ServerInfo,
  ConnectionState,
  PresenceState,
  InstanceInfo,
  CreateInstanceResponse,
  ConnectionStateResponse,
  SuccessResponse,
  WebhookConfig,
  WebhookEvent,
  InstanceSettings,
  MediaType,
  SendMessageResponse,
  QuotedMessage,
} from "./types"

// Schemas
export {
  createInstanceSchema,
  setWebhookSchema,
  setSettingsSchema,
  sendTextSchema,
  sendMediaSchema,
  sendAudioSchema,
  setPresenceSchema,
} from "./schemas"

export type {
  CreateInstanceData,
  SetWebhookData,
  SetSettingsData,
  SendTextData,
  SendMediaData,
  SendAudioData,
  SetPresenceData,
} from "./schemas"

// Server
export { getInformation } from "./server"

// Instances
export {
  createInstance,
  fetchInstances,
  fetchInstanceByName,
  getConnectionState,
  connectInstance,
  restartInstance,
  logoutInstance,
  deleteInstance,
  setPresence,
} from "./instances"

// Webhooks
export { setWebhook, getWebhook, setAppWebhook } from "./webhooks"

// Settings
export { setSettings, getSettings, setAppDefaultSettings } from "./settings"

// Messages
export {
  sendText,
  sendMedia,
  sendAudio,
  sendImage,
  sendDocument,
  getBase64FromMediaMessage,
  fetchProfilePictureUrl,
} from "./messages"

// Helpers
export {
  getHeaders,
  handleResponse,
  validateInstanceName,
  generateInstanceName,
  extractQRCode,
  createConfigFromServer,
} from "./config"
