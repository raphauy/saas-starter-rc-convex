'use client'

import { useParams } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Pencil, ExternalLink, Server, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { ClientStats } from "@/components/admin/clients/client-stats"
import { ClientUsersList } from "@/components/admin/clients/client-users-list"
import { DeleteClientButton } from "@/components/admin/clients/delete-client-button"

export default function ClientDetailPage() {
  const params = useParams()
  const id = params.id as Id<"clients">

  const client = useQuery(api.clients.getById, { clientId: id })
  const stats = useQuery(api.clients.getClientStats, { clientId: id })

  if (client === undefined || stats === undefined) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/clients">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight">{client.name}</h1>
              <Badge variant={client.isActive ? "default" : "secondary"}>
                {client.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <p className="text-muted-foreground">Detalles del cliente</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href={`/c/${client.slug}`} target="_blank">
              <ExternalLink className="mr-2 h-4 w-4" />
              Ver dashboard
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/admin/clients/${client._id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </Link>
          </Button>
          <DeleteClientButton
            clientId={client._id}
            clientName={client.name}
            contactsCount={stats?.totalContacts ?? 0}
          />
        </div>
      </div>

      {stats && <ClientStats stats={stats} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informacion del Cliente</CardTitle>
            <CardDescription>Datos generales del cliente</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Nombre</p>
              <p className="font-medium">{client.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Slug</p>
              <p className="font-medium font-mono">{client.slug}</p>
            </div>
            {client.description && (
              <div>
                <p className="text-sm text-muted-foreground">Descripcion</p>
                <p className="font-medium">{client.description}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-muted-foreground">Creado</p>
              <p className="font-medium">
                {new Date(client._creationTime).toLocaleDateString("es-ES", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Servidor Evolution</CardTitle>
            <CardDescription>Servidor de WhatsApp asignado</CardDescription>
          </CardHeader>
          <CardContent>
            {client.evolutionServer ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Server className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{client.evolutionServer.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {client.evolutionServer.url}
                    </p>
                  </div>
                </div>
                <Badge variant={client.evolutionServer.isActive ? "default" : "destructive"}>
                  {client.evolutionServer.isActive ? "Activo" : "Inactivo"}
                </Badge>
              </div>
            ) : (
              <div className="flex h-24 items-center justify-center rounded-md border border-dashed text-muted-foreground">
                Sin servidor asignado
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ClientUsersCard clientId={client._id} clientSlug={client.slug} />
    </div>
  )
}

function ClientUsersCard({ clientId, clientSlug }: { clientId: Id<"clients">; clientSlug: string }) {
  // We can't directly query clientUsers for admin view with client slug
  // The getById already gives us _count.users, but we need the full list
  // For now, we'll show the user count and link
  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuarios</CardTitle>
        <CardDescription>Usuarios asignados a este cliente</CardDescription>
      </CardHeader>
      <CardContent>
        <ClientUsersListConvex slug={clientSlug} />
      </CardContent>
    </Card>
  )
}

function ClientUsersListConvex({ slug }: { slug: string }) {
  const clientUsers = useQuery(api.clientUsers.listByClient, { slug })

  if (clientUsers === undefined) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (clientUsers.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay usuarios asignados a este cliente
      </div>
    )
  }

  return <ClientUsersList users={clientUsers.map((cu) => ({
    id: cu._id,
    role: cu.role as "admin" | "operator",
    createdAt: new Date(cu._creationTime),
    user: {
      id: cu.user._id,
      name: cu.user.name ?? null,
      email: cu.user.email ?? '',
      image: cu.user.image ?? null,
    },
  }))} />
}
