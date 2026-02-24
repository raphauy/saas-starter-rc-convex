'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { AdminSidebarClient } from './admin-sidebar-client'

export function AdminSidebar() {
  const user = useQuery(api.users.currentUser)
  const clients = useQuery(api.clients.list)

  const recentClients = (clients ?? []).slice(0, 10).map((c) => ({
    id: c._id,
    name: c.name,
    slug: c.slug,
    image: c.image ?? null,
  }))

  return (
    <AdminSidebarClient
      user={{
        name: user?.name ?? 'Admin',
        email: user?.email ?? '',
        image: user?.image ?? undefined,
      }}
      recentClients={recentClients}
    />
  )
}
