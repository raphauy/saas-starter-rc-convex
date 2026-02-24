import { z } from "zod"

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const createClientSchema = z.object({
  name: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre no puede exceder 100 caracteres"),
  slug: z
    .string()
    .min(1, "El slug es obligatorio")
    .max(50, "El slug no puede exceder 50 caracteres")
    .regex(
      slugRegex,
      "El slug solo puede contener letras minúsculas, números y guiones"
    ),
  description: z
    .string()
    .max(500, "La descripción no puede exceder 500 caracteres")
    .optional(),
  image: z.string().url("La URL de la imagen debe ser válida").optional(),
  evolutionServerId: z.string().cuid("ID de servidor inválido").optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
})

export const updateClientSchema = z.object({
  name: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "El nombre no puede exceder 100 caracteres")
    .optional(),
  slug: z
    .string()
    .min(1, "El slug es obligatorio")
    .max(50, "El slug no puede exceder 50 caracteres")
    .regex(
      slugRegex,
      "El slug solo puede contener letras minúsculas, números y guiones"
    )
    .optional(),
  description: z
    .string()
    .max(500, "La descripción no puede exceder 500 caracteres")
    .nullable()
    .optional(),
  image: z.string().url("La URL de la imagen debe ser válida").nullable().optional(),
  evolutionServerId: z.string().cuid("ID de servidor inválido").nullable().optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  isActive: z.boolean().optional(),
})

export type CreateClientInput = z.infer<typeof createClientSchema>
export type UpdateClientInput = z.infer<typeof updateClientSchema>

// Aliases used by client-form component
export const clientSchema = createClientSchema
export type ClientFormData = CreateClientInput
