'use client'

import Link from "next/link"
import { Plus, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ServersTable } from "@/components/admin/evolution-servers/servers-table"

export default function AdminEvolutionServersPage() {
  const servers = useQuery(api.evolutionServers.list, {})

  if (!servers) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  const mappedServers = servers.map((s) => ({
    id: s._id,
    name: s.name,
    url: s.url,
    isActive: s.isActive,
    createdAt: new Date(s._creationTime),
    _count: { clients: s._count.clients },
  }))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Servidores Evolution</h1>
          <p className="text-muted-foreground">
            Gestiona los servidores de WhatsApp.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/evolution-servers/new">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Servidor
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Servidores</CardTitle>
          <CardDescription>
            Servidores Evolution API registrados en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ServersTable servers={mappedServers} />
        </CardContent>
      </Card>
    </div>
  )
}
