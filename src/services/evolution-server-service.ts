import { prisma } from "@/lib/prisma"
import { encrypt, decrypt } from "@/lib/encryption"
import { getInformation, createConfigFromServer } from "@/lib/evolution-api"

export interface CreateEvolutionServerData {
  name: string
  url: string
  apiKey: string
  allowedIps?: string | null
}

export interface UpdateEvolutionServerData {
  name?: string
  url?: string
  apiKey?: string
  allowedIps?: string | null
  isActive?: boolean
}

export async function getEvolutionServers(includeInactive = true) {
  return prisma.evolutionServer.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: { _count: { select: { clients: true } } },
    orderBy: { createdAt: "desc" },
  })
}

export async function getEvolutionServerById(id: string) {
  return prisma.evolutionServer.findUnique({
    where: { id },
    include: { _count: { select: { clients: true } } },
  })
}

export async function createEvolutionServer(data: CreateEvolutionServerData) {
  return prisma.evolutionServer.create({
    data: {
      name: data.name,
      url: data.url,
      apiKey: encrypt(data.apiKey),
      allowedIps: data.allowedIps || null,
    },
  })
}

export async function updateEvolutionServer(
  id: string,
  data: UpdateEvolutionServerData
) {
  const updateData: Record<string, unknown> = {}

  if (data.name !== undefined) updateData.name = data.name
  if (data.url !== undefined) updateData.url = data.url
  if (data.apiKey !== undefined) updateData.apiKey = encrypt(data.apiKey)
  if (data.allowedIps !== undefined) updateData.allowedIps = data.allowedIps
  if (data.isActive !== undefined) updateData.isActive = data.isActive

  return prisma.evolutionServer.update({
    where: { id },
    data: updateData,
  })
}

export async function deleteEvolutionServer(id: string) {
  return prisma.evolutionServer.update({
    where: { id },
    data: { isActive: false },
  })
}

export async function testEvolutionServerConnection(id: string) {
  const server = await getEvolutionServerById(id)

  if (!server) {
    return { success: false as const, error: "Servidor no encontrado" }
  }

  const config = createConfigFromServer({
    url: server.url,
    apiKey: decrypt(server.apiKey),
  })

  return getInformation(config)
}

export async function testEvolutionServerCredentials(url: string, apiKey: string) {
  const config = createConfigFromServer({ url, apiKey })
  return getInformation(config)
}
