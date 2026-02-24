import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"

export interface CreateClientData {
  name: string
  slug: string
  description?: string
  image?: string
  evolutionServerId?: string
  settings?: Prisma.InputJsonValue
}

export interface UpdateClientData {
  name?: string
  slug?: string
  description?: string
  image?: string | null
  evolutionServerId?: string | null
  settings?: Prisma.InputJsonValue
  isActive?: boolean
}

export interface ClientStats {
  totalUsers: number
  adminUsers: number
  operatorUsers: number
  totalContacts: number
}

export async function getClients() {
  return prisma.client.findMany({
    where: { isActive: true },
    include: {
      evolutionServer: {
        select: { id: true, name: true, isActive: true },
      },
      _count: { select: { users: true } },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getClientById(id: string) {
  return prisma.client.findUnique({
    where: { id },
    include: {
      evolutionServer: {
        select: { id: true, name: true, url: true, isActive: true },
      },
      _count: { select: { users: true } },
    },
  })
}

export async function getClientBySlug(slug: string) {
  return prisma.client.findUnique({
    where: { slug },
    include: {
      evolutionServer: {
        select: { id: true, name: true, url: true, isActive: true },
      },
      _count: { select: { users: true } },
    },
  })
}

export async function createClient(data: CreateClientData) {
  return prisma.client.create({
    data: {
      name: data.name,
      slug: data.slug,
      description: data.description,
      image: data.image,
      evolutionServerId: data.evolutionServerId,
      settings: data.settings ?? {},
    },
  })
}

export async function updateClient(id: string, data: UpdateClientData) {
  const updateData: Record<string, unknown> = {}

  if (data.name !== undefined) updateData.name = data.name
  if (data.slug !== undefined) updateData.slug = data.slug
  if (data.description !== undefined) updateData.description = data.description
  if (data.image !== undefined) updateData.image = data.image
  if (data.evolutionServerId !== undefined)
    updateData.evolutionServerId = data.evolutionServerId
  if (data.settings !== undefined) updateData.settings = data.settings
  if (data.isActive !== undefined) updateData.isActive = data.isActive

  return prisma.client.update({
    where: { id },
    data: updateData,
  })
}

export async function deleteClient(id: string) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      _count: {
        select: { contacts: true },
      },
    },
  })

  if (!client) {
    throw new Error("Cliente no encontrado")
  }

  if (client._count.contacts > 0) {
    throw new Error(
      `No se puede eliminar el cliente porque tiene ${client._count.contacts} contactos. Elimine los contactos primero.`
    )
  }

  await prisma.client.delete({
    where: { id },
  })

  return { deleted: true, name: client.name }
}

export async function toggleClientStatus(id: string) {
  const client = await prisma.client.findUnique({
    where: { id },
    select: { isActive: true },
  })

  if (!client) {
    throw new Error("Cliente no encontrado")
  }

  return prisma.client.update({
    where: { id },
    data: { isActive: !client.isActive },
  })
}

export async function getClientStats(id: string): Promise<ClientStats | null> {
  const client = await prisma.client.findUnique({
    where: { id },
    select: { id: true },
  })

  if (!client) {
    return null
  }

  const [totalUsers, adminUsers, operatorUsers, totalContacts] = await Promise.all([
    prisma.clientUser.count({ where: { clientId: id } }),
    prisma.clientUser.count({ where: { clientId: id, role: "admin" } }),
    prisma.clientUser.count({ where: { clientId: id, role: "operator" } }),
    prisma.contact.count({ where: { clientId: id } }),
  ])

  return {
    totalUsers,
    adminUsers,
    operatorUsers,
    totalContacts,
  }
}

export async function checkUserAccessToClient(
  userId: string,
  clientId: string
): Promise<boolean> {
  const access = await prisma.clientUser.findFirst({
    where: { userId, clientId },
    select: { id: true },
  })
  return !!access
}

export async function getClientUsers(clientId: string) {
  return prisma.clientUser.findMany({
    where: { clientId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getAllClients() {
  return prisma.client.findMany({
    include: {
      evolutionServer: {
        select: { id: true, name: true, isActive: true },
      },
      _count: { select: { users: true } },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getRecentClients(limit: number = 10) {
  return prisma.client.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
}

export async function generateUniqueSlug(baseName: string): Promise<string> {
  const baseSlug = baseName
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  let slug = baseSlug || 'client'
  let suffix = 0

  while (await getClientBySlug(slug)) {
    suffix++
    slug = `${baseSlug}-${suffix}`
  }

  return slug
}
