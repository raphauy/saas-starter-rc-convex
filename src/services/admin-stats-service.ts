import { prisma } from "@/lib/prisma"

export interface DashboardStats {
  clientCount: number
  evolutionServerCount: number
  activeEvolutionServerCount: number
  userCount: number
}

export interface MessageStats {
  today: number
  thisWeek: number
  thisMonth: number
  total: number
}

export interface WhatsappAlert {
  id: string
  type: "warning" | "error" | "info"
  serverName: string
  clientName: string
  message: string
}

export interface RecentActivity {
  id: string
  type: "client_created" | "user_created" | "server_created" | "connection"
  description: string
  createdAt: Date
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [clientCount, evolutionServerCount, activeEvolutionServerCount, userCount] =
    await Promise.all([
      prisma.client.count({ where: { isActive: true } }),
      prisma.evolutionServer.count(),
      prisma.evolutionServer.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isActive: true } }),
    ])

  return { clientCount, evolutionServerCount, activeEvolutionServerCount, userCount }
}

export async function getMessageStats(): Promise<MessageStats> {
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(startOfDay)
  startOfWeek.setDate(startOfDay.getDate() - startOfDay.getDay())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [today, thisWeek, thisMonth, total] = await Promise.all([
    prisma.message.count({ where: { type: "MANUAL", createdAt: { gte: startOfDay } } }),
    prisma.message.count({ where: { type: "MANUAL", createdAt: { gte: startOfWeek } } }),
    prisma.message.count({ where: { type: "MANUAL", createdAt: { gte: startOfMonth } } }),
    prisma.message.count({ where: { type: "MANUAL" } }),
  ])

  return { today, thisWeek, thisMonth, total }
}

export async function getWhatsappAlerts(): Promise<WhatsappAlert[]> {
  // Return instances that are active but may have connectivity issues
  const instances = await prisma.whatsappInstance.findMany({
    where: { isActive: true },
    include: {
      client: { select: { name: true } },
      evolutionServer: { select: { name: true, isActive: true } },
    },
    take: 10,
  })

  const alerts: WhatsappAlert[] = []

  for (const instance of instances) {
    if (!instance.evolutionServer.isActive) {
      alerts.push({
        id: instance.id,
        type: "error",
        serverName: instance.evolutionServer.name,
        clientName: instance.client.name,
        message: `Servidor Evolution inactivo para la instancia ${instance.name}`,
      })
    } else if (!instance.phoneNumber) {
      alerts.push({
        id: instance.id,
        type: "warning",
        serverName: instance.evolutionServer.name,
        clientName: instance.client.name,
        message: `Instancia ${instance.name} sin número de teléfono conectado`,
      })
    }
  }

  return alerts
}

export async function getRecentActivity(): Promise<RecentActivity[]> {
  const [recentClients, recentUsers, recentServers] = await Promise.all([
    prisma.client.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, createdAt: true },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, createdAt: true },
    }),
    prisma.evolutionServer.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, createdAt: true },
    }),
  ])

  const activities: RecentActivity[] = [
    ...recentClients.map((c) => ({
      id: `client-${c.id}`,
      type: "client_created" as const,
      description: `Cliente "${c.name}" creado`,
      createdAt: c.createdAt,
    })),
    ...recentUsers.map((u) => ({
      id: `user-${u.id}`,
      type: "user_created" as const,
      description: `Usuario "${u.name || u.email}" registrado`,
      createdAt: u.createdAt,
    })),
    ...recentServers.map((s) => ({
      id: `server-${s.id}`,
      type: "server_created" as const,
      description: `Servidor "${s.name}" configurado`,
      createdAt: s.createdAt,
    })),
  ]

  return activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10)
}
