"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
interface MessageStats {
  today: number
  thisWeek: number
  thisMonth: number
  total: number
}

interface MessagesChartProps {
  stats: MessageStats
}

export function MessagesChart({ stats }: MessagesChartProps) {
  const data = [
    { label: "Hoy", value: stats.today },
    { label: "Esta semana", value: stats.thisWeek },
    { label: "Este mes", value: stats.thisMonth },
    { label: "Total", value: stats.total },
  ]

  const maxValue = Math.max(...data.map((d) => d.value), 1)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mensajes Enviados</CardTitle>
        <CardDescription>Estadísticas de mensajes por período</CardDescription>
      </CardHeader>
      <CardContent>
        {stats.total === 0 ? (
          <div className="flex h-[200px] items-center justify-center text-muted-foreground">
            <p>No hay datos de mensajes disponibles</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-medium">{item.value.toLocaleString()}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${(item.value / maxValue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
