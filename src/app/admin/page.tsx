'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, MessageSquare, Server, Users } from "lucide-react"

export default function AdminDashboardPage() {
  const stats = useQuery(api.adminStats.getStats)

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const cards = [
    {
      title: "Clientes",
      value: stats.clientCount,
      description: "clientes activos",
      icon: Building2,
    },
    {
      title: "Servidores",
      value: `${stats.activeEvolutionServerCount}/${stats.evolutionServerCount}`,
      description: "servidores activos",
      icon: Server,
    },
    {
      title: "Usuarios",
      value: stats.userCount,
      description: "usuarios registrados",
      icon: Users,
    },
    {
      title: "Mensajes",
      value: stats.messageCount,
      description: `${stats.messageStats.today} hoy`,
      icon: MessageSquare,
    },
  ]

  const messageData = [
    { label: "Hoy", value: stats.messageStats.today },
    { label: "Esta semana", value: stats.messageStats.thisWeek },
    { label: "Este mes", value: stats.messageStats.thisMonth },
    { label: "Total", value: stats.messageStats.total },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Bienvenido al panel de administracion.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Mensajes Enviados</CardTitle>
            <CardDescription>Resumen de mensajes manuales</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              {messageData.map((item) => (
                <div key={item.label} className="space-y-1">
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p className="text-2xl font-bold">{item.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen</CardTitle>
            <CardDescription>Estado general del sistema</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Contactos</span>
              <span className="font-medium">{stats.contactCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Conversaciones</span>
              <span className="font-medium">{stats.conversationCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Mensajes totales</span>
              <span className="font-medium">{stats.messageCount}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
