import { auth } from '@/lib/auth'
import { getRecentClients } from '@/services/client-service'
import { AdminSidebarClient } from './admin-sidebar-client'

export async function AdminSidebar() {
  const session = await auth()
  const recentClients = await getRecentClients(10)

  return (
    <AdminSidebarClient
      user={{
        name: session?.user?.name ?? 'Admin',
        email: session?.user?.email ?? '',
        image: session?.user?.image ?? undefined,
      }}
      recentClients={recentClients}
    />
  )
}
