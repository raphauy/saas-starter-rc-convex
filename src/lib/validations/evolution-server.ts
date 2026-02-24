import { z } from "zod"

export const createEvolutionServerSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100),
  url: z.string().url("La URL debe ser válida"),
  apiKey: z.string().min(1, "El API Key es requerido"),
  allowedIps: z.string().nullable().optional(),
})

export const updateEvolutionServerSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  url: z.string().url().optional(),
  apiKey: z.string().min(1).optional(),
  allowedIps: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
})

export type CreateEvolutionServerInput = z.infer<typeof createEvolutionServerSchema>
export type UpdateEvolutionServerInput = z.infer<typeof updateEvolutionServerSchema>
