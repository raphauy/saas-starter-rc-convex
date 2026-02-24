import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react"
interface WhatsappAlert {
  id: string
  type: "warning" | "error" | "info"
  serverName: string
  clientName: string
  message: string
}

interface WhatsappAlertsProps {
  alerts: WhatsappAlert[]
}

const alertIcons = {
  warning: AlertTriangle,
  error: AlertCircle,
  info: Info,
}

const alertColors = {
  warning: "text-yellow-500",
  error: "text-red-500",
  info: "text-blue-500",
}

export function WhatsappAlerts({ alerts }: WhatsappAlertsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alertas WhatsApp</CardTitle>
        <CardDescription>Estado de conexión de instancias</CardDescription>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span>Sin alertas activas</span>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const Icon = alertIcons[alert.type]
              const colorClass = alertColors[alert.type]

              return (
                <div key={alert.id} className="flex items-start gap-3">
                  <Icon className={`h-4 w-4 mt-0.5 ${colorClass}`} />
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {alert.serverName} - {alert.clientName}
                    </p>
                    <p className="text-sm text-muted-foreground">{alert.message}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
