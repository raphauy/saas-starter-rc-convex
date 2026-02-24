import { prisma } from '@/lib/prisma'
import { z } from 'zod'

export const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
})

export type CreateUserInput = z.infer<typeof createUserSchema>

export type UserWithStringRole = {
  id: string
  email: string
  name: string | null
  image: string | null
  role: string
  isOnboarded: boolean
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

function normalizeRole(role: string | null): string {
  return role ?? ''
}

export async function getUserByEmail(email: string): Promise<UserWithStringRole | null> {
  const user = await prisma.user.findUnique({
    where: { email },
  })

  if (!user) return null

  return {
    ...user,
    role: normalizeRole(user.role),
  }
}

export async function getUserById(id: string): Promise<UserWithStringRole | null> {
  const user = await prisma.user.findUnique({
    where: { id },
  })

  if (!user) return null

  return {
    ...user,
    role: normalizeRole(user.role),
  }
}

export async function createUser(data: CreateUserInput): Promise<UserWithStringRole> {
  const validated = createUserSchema.parse(data)

  const user = await prisma.user.create({
    data: {
      email: validated.email,
      name: validated.name ?? null,
    },
  })

  return {
    ...user,
    role: normalizeRole(user.role),
  }
}

export async function getOrCreateUser(email: string): Promise<UserWithStringRole> {
  const existingUser = await getUserByEmail(email)

  if (existingUser) {
    return existingUser
  }

  return createUser({ email })
}

export async function getUserClientRole(
  userId: string,
  clientSlug: string
): Promise<string | null> {
  const clientUser = await prisma.clientUser.findFirst({
    where: {
      userId,
      client: {
        slug: clientSlug,
      },
    },
    select: {
      role: true,
    },
  })

  return clientUser?.role ?? null
}

export type ClientBasic = {
  id: string
  name: string
  slug: string
  image: string | null
}

export async function getUserClients(userId: string): Promise<ClientBasic[]> {
  const clientUsers = await prisma.clientUser.findMany({
    where: {
      userId,
      client: {
        isActive: true,
      },
    },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          slug: true,
          image: true,
        },
      },
    },
    orderBy: {
      client: {
        name: 'asc',
      },
    },
  })

  return clientUsers.map((cu) => cu.client)
}

export async function getClientBySlug(slug: string): Promise<ClientBasic | null> {
  const client = await prisma.client.findUnique({
    where: { slug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
    },
  })

  return client
}

export async function getAllActiveClients(): Promise<ClientBasic[]> {
  return prisma.client.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      image: true,
    },
    orderBy: { name: 'asc' },
  })
}

export async function getUserRoleAndFirstClient(
  userId: string
): Promise<{ role: string; firstClientSlug: string | null }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      clients: {
        select: {
          client: {
            select: { slug: true },
          },
        },
        take: 1,
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  return {
    role: normalizeRole(user?.role ?? null),
    firstClientSlug: user?.clients[0]?.client.slug ?? null,
  }
}

// Admin panel functions

export interface UpdateUserData {
  email?: string
  name?: string
  image?: string | null
  isOnboarded?: boolean
}

export async function getUsers() {
  return prisma.user.findMany({
    include: {
      _count: { select: { clients: true } },
      clients: {
        include: {
          client: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        orderBy: {
          client: {
            name: "asc",
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getSuperadmins() {
  return prisma.user.findMany({
    where: { role: "superadmin" },
    orderBy: { createdAt: "desc" },
  })
}

export async function updateUser(id: string, data: UpdateUserData) {
  const updateData: Record<string, unknown> = {}

  if (data.email !== undefined) updateData.email = data.email
  if (data.name !== undefined) updateData.name = data.name
  if (data.image !== undefined) updateData.image = data.image
  if (data.isOnboarded !== undefined) updateData.isOnboarded = data.isOnboarded

  return prisma.user.update({
    where: { id },
    data: updateData,
  })
}

export async function setSuperadminRole(id: string, isSuperadmin: boolean) {
  return prisma.user.update({
    where: { id },
    data: { role: isSuperadmin ? "superadmin" : null },
  })
}

export async function toggleUserStatus(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { isActive: true },
  })

  if (!user) {
    throw new Error("Usuario no encontrado")
  }

  return prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
  })
}

export async function deleteUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  })

  if (!user) {
    throw new Error("Usuario no encontrado")
  }

  return prisma.user.delete({
    where: { id },
  })
}
