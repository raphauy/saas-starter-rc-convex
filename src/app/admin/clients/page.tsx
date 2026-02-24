'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ClientsTable } from "@/components/admin/clients/clients-table"
import { ClientsPageHeader } from "@/components/admin/clients/clients-page-header"
import { Loader2 } from "lucide-react"

export default function AdminClientsPage() {
  const clients = useQuery(api.clients.list)

  if (!clients) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <ClientsPageHeader />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  const mappedClients = clients.map((c) => ({
    id: c._id,
    name: c.name,
    slug: c.slug,
    description: c.description ?? null,
    image: c.image ?? null,
    isActive: c.isActive,
    createdAt: new Date(c._creationTime),
    evolutionServer: c.evolutionServer
      ? { id: c.evolutionServer._id, name: c.evolutionServer.name, isActive: c.evolutionServer.isActive }
      : null,
    _count: { users: c._count.users },
  }))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <ClientsPageHeader />

      <Card>
        <CardHeader>
          <CardTitle>Lista de Clientes</CardTitle>
          <CardDescription>
            Clientes registrados en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ClientsTable clients={mappedClients} />
        </CardContent>
      </Card>
    </div>
  )
}
