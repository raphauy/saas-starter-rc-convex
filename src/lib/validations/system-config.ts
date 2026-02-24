import { z } from "zod"

export const sendTimeLimitSchema = z.object({
  enabled: z.boolean(),
  startHour: z.number().min(0).max(23),
  startMinute: z.number().min(0).max(59),
  endHour: z.number().min(0).max(23),
  endMinute: z.number().min(0).max(59),
})

export const messageDelaySchema = z.object({
  minSeconds: z.number().min(10).max(300),
  maxSeconds: z.number().min(10).max(600),
})

export const maxCampaignContactsSchema = z.number().min(10).max(10000)

export type SendTimeLimitInput = z.infer<typeof sendTimeLimitSchema>
export type MessageDelayInput = z.infer<typeof messageDelaySchema>
