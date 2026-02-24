// TODO: Add SystemConfig model to Prisma schema to persist these settings
// For now, returns defaults from environment variables

export interface SendTimeLimitConfig {
  enabled: boolean
  startHour: number
  startMinute: number
  endHour: number
  endMinute: number
}

export interface MessageDelayConfig {
  minSeconds: number
  maxSeconds: number
}

// In-memory config store (replace with DB persistence when SystemConfig model is added)
let sendTimeLimitConfig: SendTimeLimitConfig = {
  enabled: false,
  startHour: 8,
  startMinute: 0,
  endHour: 19,
  endMinute: 0,
}

let messageDelayConfig: MessageDelayConfig = {
  minSeconds: 60,
  maxSeconds: 120,
}

let maxCampaignContacts = 100

export async function getSendTimeLimit(): Promise<SendTimeLimitConfig> {
  return sendTimeLimitConfig
}

export async function updateSendTimeLimit(config: SendTimeLimitConfig): Promise<void> {
  sendTimeLimitConfig = config
}

export async function getMessageDelay(): Promise<MessageDelayConfig> {
  return messageDelayConfig
}

export async function updateMessageDelay(config: MessageDelayConfig): Promise<void> {
  messageDelayConfig = config
}

export async function getMaxCampaignContacts(): Promise<number> {
  return maxCampaignContacts
}

export async function updateMaxCampaignContacts(value: number): Promise<void> {
  maxCampaignContacts = value
}
