import { prisma } from "@/lib/prisma"

export interface WhatsappInstanceForAdmin {
  id: string
  instanceId: string
  instanceName: string
  name: string
  phoneNumber: string | null
  profileName: string | null
  profilePictureUrl: string | null
  isActive: boolean
  createdAt: Date
  client: {
    id: string
    name: string
    slug: string
  }
  evolutionServer: {
    id: string
    name: string
    url: string
    apiKey: string
  }
}

export async function getWhatsappInstanceByName(instanceName: string) {
  return prisma.whatsappInstance.findFirst({
    where: { instanceName },
    include: {
      client: {
        include: {
          evolutionServer: true,
        },
      },
      evolutionServer: true,
    },
  })
}

export async function getWhatsappInstanceById(id: string) {
  return prisma.whatsappInstance.findUnique({
    where: { id },
    include: {
      client: {
        include: {
          evolutionServer: true,
        },
      },
      evolutionServer: true,
    },
  })
}

export async function getInstancesForClient(clientId: string) {
  return prisma.whatsappInstance.findMany({
    where: { clientId },
    include: {
      evolutionServer: {
        select: { id: true, name: true, url: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getWhatsappInstances() {
  return getAllWhatsappInstances()
}

export async function getAllWhatsappInstances(): Promise<WhatsappInstanceForAdmin[]> {
  return prisma.whatsappInstance.findMany({
    include: {
      client: {
        select: { id: true, name: true, slug: true },
      },
      evolutionServer: {
        select: { id: true, name: true, url: true, apiKey: true },
      },
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function getInstanceStatusById(
  instanceId: string
): Promise<{ state: string; isConnected: boolean }> {
  const instance = await prisma.whatsappInstance.findUnique({
    where: { id: instanceId },
    include: {
      evolutionServer: { select: { url: true, apiKey: true } },
    },
  })

  if (!instance) {
    throw new Error("Instance not found")
  }

  try {
    const response = await fetch(
      `${instance.evolutionServer.url}/instance/connectionState/${instance.instanceName}`,
      {
        headers: { apikey: instance.evolutionServer.apiKey },
        signal: AbortSignal.timeout(5000),
      }
    )

    if (!response.ok) {
      return { state: "close", isConnected: false }
    }

    const data = await response.json()
    const state = data?.instance?.state ?? "close"
    return { state, isConnected: state === "open" }
  } catch {
    return { state: "close", isConnected: false }
  }
}
