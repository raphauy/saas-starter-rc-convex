import { z } from "zod"

export const updateUserSchema = z.object({
  email: z.string().email("Email inválido").optional(),
  name: z.string().nullable().optional(),
})

export type UpdateUserInput = z.infer<typeof updateUserSchema>
