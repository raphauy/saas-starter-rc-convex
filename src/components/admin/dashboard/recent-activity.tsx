import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Server, User, Wifi } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
interface RecentActivity {
  id: string
  type: "client_created" | "user_created" | "server_created" | "connection"
  description: string
  createdAt: Date
}

interface RecentActivityProps {
  activities: RecentActivity[]
}

const activityIcons = {
  client_created: Building2,
  user_created: User,
  server_created: Server,
  connection: Wifi,
}

export function RecentActivityList({ activities }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actividad Reciente</CardTitle>
        <CardDescription>Últimas acciones en el sistema</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay actividad reciente</p>
        ) : (
          <div className="space-y-4">
            {activities.map((activity) => {
              const Icon = activityIcons[activity.type]

              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className="rounded-full bg-muted p-2">
                    <Icon className="h-3 w-3 text-muted-foreground" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm leading-none">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(activity.createdAt, {
                        addSuffix: true,
                        locale: es,
                      })}
                    </p>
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
