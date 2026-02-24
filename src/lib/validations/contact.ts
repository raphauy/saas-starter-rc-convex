import { z } from 'zod'

const phoneSchema = z
  .string()
  .min(1, 'El teléfono es obligatorio')
  .regex(
    /^\+?[1-9]\d{6,14}$/,
    'Formato de teléfono inválido. Use formato internacional (+59899123456)'
  )

export const createContactSchema = z.object({
  firstName: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  lastName: z.string().max(100, 'El apellido no puede exceder 100 caracteres').optional(),
  phone: phoneSchema,
  email: z.string().email('Correo electrónico inválido').optional().or(z.literal('')),
  profilePictureUrl: z.string().url('URL inválida').optional().nullable(),
})

export const updateContactSchema = createContactSchema.partial().extend({
  isActive: z.boolean().optional(),
})

export const contactFiltersSchema = z.object({
  search: z.string().optional(),
  isActive: z.boolean().optional(),
})

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(25),
})

export type CreateContactInput = z.infer<typeof createContactSchema>
export type UpdateContactInput = z.infer<typeof updateContactSchema>
export type ContactFiltersInput = z.infer<typeof contactFiltersSchema>
export type PaginationInput = z.infer<typeof paginationSchema>
