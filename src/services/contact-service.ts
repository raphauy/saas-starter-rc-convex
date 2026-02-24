import { prisma } from "@/lib/prisma"

export interface CreateContactData {
  firstName: string
  lastName?: string
  phone: string
  email?: string
  clientId: string
  profilePictureUrl?: string
}

export interface UpdateContactData {
  firstName?: string
  lastName?: string | null
  phone?: string
  email?: string | null
  profilePictureUrl?: string | null
}

export interface GetContactsParams {
  clientId: string
  search?: string
  page?: number
  pageSize?: number
  isActive?: boolean
}

export async function getContacts(params: GetContactsParams) {
  const { clientId, search, page = 1, pageSize = 50, isActive } = params

  const where: Record<string, unknown> = { clientId }

  if (isActive !== undefined) {
    where.isActive = isActive
  }

  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
      { email: { contains: search, mode: "insensitive" } },
    ]
  }

  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      orderBy: { firstName: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.contact.count({ where }),
  ])

  return {
    contacts,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  }
}

export async function getContactById(id: string, clientId: string) {
  return prisma.contact.findFirst({
    where: { id, clientId },
    include: {
      conversations: {
        orderBy: { lastMessageAt: "desc" },
        take: 5,
      },
    },
  })
}

export async function createContact(data: CreateContactData) {
  return prisma.contact.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email,
      clientId: data.clientId,
      profilePictureUrl: data.profilePictureUrl,
    },
  })
}

export async function updateContact(id: string, clientId: string, data: UpdateContactData) {
  const contact = await prisma.contact.findFirst({
    where: { id, clientId },
  })

  if (!contact) {
    throw new Error("Contacto no encontrado")
  }

  const updateData: Record<string, unknown> = {}

  if (data.firstName !== undefined) updateData.firstName = data.firstName
  if (data.lastName !== undefined) updateData.lastName = data.lastName
  if (data.phone !== undefined) updateData.phone = data.phone
  if (data.email !== undefined) updateData.email = data.email
  if (data.profilePictureUrl !== undefined) updateData.profilePictureUrl = data.profilePictureUrl

  return prisma.contact.update({
    where: { id },
    data: updateData,
  })
}

export async function toggleContactActive(id: string, clientId: string) {
  const contact = await prisma.contact.findFirst({
    where: { id, clientId },
    select: { isActive: true },
  })

  if (!contact) {
    throw new Error("Contacto no encontrado")
  }

  return prisma.contact.update({
    where: { id },
    data: { isActive: !contact.isActive },
  })
}
