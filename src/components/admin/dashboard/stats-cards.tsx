import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, MessageSquare, Server, Users } from "lucide-react"
interface DashboardStats {
  clientCount: number
  evolutionServerCount: number
  activeEvolutionServerCount: number
  userCount: number
}

interface MessageStats {
  today: number
  thisWeek: number
  thisMonth: number
  total: number
}

interface StatsCardsProps {
  stats: DashboardStats
  messageStats: MessageStats
}

export function StatsCards({ stats, messageStats }: StatsCardsProps) {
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
      value: messageStats.thisMonth,
      description: "mensajes este mes",
      icon: MessageSquare,
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="text-muted-foreground h-4 w-4" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <CardDescription>{card.description}</CardDescription>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
