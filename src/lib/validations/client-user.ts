import { z } from "zod"

export const inviteClientUserSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  name: z.string().optional(),
  role: z.enum(["admin", "operator"]),
})

export const updateClientUserRoleSchema = z.object({
  role: z.enum(["admin", "operator"]),
})

export type InviteClientUserData = z.infer<typeof inviteClientUserSchema>
export type UpdateClientUserRoleData = z.infer<typeof updateClientUserRoleSchema>
