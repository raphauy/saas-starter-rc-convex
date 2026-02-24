import { StatsCards } from "@/components/admin/dashboard/stats-cards"
import { MessagesChart } from "@/components/admin/dashboard/messages-chart"
import { WhatsappAlerts } from "@/components/admin/dashboard/whatsapp-alerts"
import { RecentActivityList } from "@/components/admin/dashboard/recent-activity"
import {
  getDashboardStats,
  getMessageStats,
  getWhatsappAlerts,
  getRecentActivity,
} from "@/services/admin-stats-service"

export default async function AdminDashboardPage() {
  const [stats, messageStats, alerts, activities] = await Promise.all([
    getDashboardStats(),
    getMessageStats(),
    getWhatsappAlerts(),
    getRecentActivity(),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Bienvenido al panel de administración.</p>
      </div>

      <StatsCards stats={stats} messageStats={messageStats} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <MessagesChart stats={messageStats} />
        <WhatsappAlerts alerts={alerts} />
        <RecentActivityList activities={activities} />
      </div>
    </div>
  )
}
