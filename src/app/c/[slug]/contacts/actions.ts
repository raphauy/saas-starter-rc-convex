'use server'

import { revalidatePath } from 'next/cache'
import { requireClientMember } from '@/lib/client-auth'
import {
  getContacts,
  getContactById,
  createContact,
  updateContact,
  toggleContactActive,
} from '@/services/contact-service'

type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

export async function getContactsAction(
  slug: string,
  params?: { search?: string; page?: number; pageSize?: number }
): Promise<ActionResult<{ contacts: unknown[]; total: number }>> {
  try {
    const { client } = await requireClientMember(slug)
    const result = await getContacts({
      clientId: client.id,
      search: params?.search,
      page: params?.page,
      pageSize: params?.pageSize,
    })
    return { success: true, data: result }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cargar contactos',
    }
  }
}

export async function getContactAction(
  slug: string,
  contactId: string
): Promise<ActionResult<unknown>> {
  try {
    const { client } = await requireClientMember(slug)
    const contact = await getContactById(contactId, client.id)
    if (!contact) {
      return { success: false, error: 'Contacto no encontrado' }
    }
    return { success: true, data: contact }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cargar contacto',
    }
  }
}

export async function createContactAction(
  slug: string,
  data: { firstName: string; lastName?: string; phone: string; email?: string }
): Promise<ActionResult> {
  try {
    const { client } = await requireClientMember(slug)
    await createContact({ ...data, clientId: client.id })
    revalidatePath(`/c/${slug}/contacts`)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al crear contacto',
    }
  }
}

export async function updateContactAction(
  slug: string,
  contactId: string,
  data: { firstName?: string; lastName?: string | null; phone?: string; email?: string | null }
): Promise<ActionResult> {
  try {
    const { client } = await requireClientMember(slug)
    await updateContact(contactId, client.id, data)
    revalidatePath(`/c/${slug}/contacts`)
    revalidatePath(`/c/${slug}/contacts/${contactId}`)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar contacto',
    }
  }
}

export async function toggleContactActiveAction(
  slug: string,
  contactId: string
): Promise<ActionResult> {
  try {
    const { client } = await requireClientMember(slug)
    await toggleContactActive(contactId, client.id)
    revalidatePath(`/c/${slug}/contacts`)
    revalidatePath(`/c/${slug}/contacts/${contactId}`)
    return { success: true }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al cambiar estado del contacto',
    }
  }
}
