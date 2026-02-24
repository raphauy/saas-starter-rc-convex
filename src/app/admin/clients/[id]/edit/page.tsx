'use client'

import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ClientForm } from "@/components/admin/clients/client-form"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'

export default function EditClientPage() {
  const params = useParams()
  const id = params.id as Id<"clients">

  const client = useQuery(api.clients.getById, { clientId: id })
  const servers = useQuery(api.evolutionServers.list, { includeInactive: false })

  if (client === undefined || servers === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  if (client === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Cliente no encontrado</p>
      </div>
    )
  }

  const mappedServers = servers.map((s) => ({
    id: s._id,
    name: s.name,
    isActive: s.isActive,
  }))

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href={`/admin/clients/${client._id}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al cliente
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Editar Cliente</h1>
          <p className="text-muted-foreground">
            Modifica los datos de {client.name}
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informacion del cliente</CardTitle>
          <CardDescription>
            Actualiza los datos del cliente
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClientForm
            mode="edit"
            client={{
              id: client._id,
              name: client.name,
              slug: client.slug,
              description: client.description ?? null,
              image: client.image ?? null,
              evolutionServerId: client.evolutionServerId ?? null,
            }}
            evolutionServers={mappedServers}
          />
        </CardContent>
      </Card>
    </div>
  )
}
