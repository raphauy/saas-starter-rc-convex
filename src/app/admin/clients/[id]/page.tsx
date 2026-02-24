import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronLeft, Pencil, ExternalLink, Server } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getClientById, getClientStats, getClientUsers } from "@/services/client-service"
import { ClientStats } from "@/components/admin/clients/client-stats"
import { ClientUsersList } from "@/components/admin/clients/client-users-list"
import { DeleteClientButton } from "@/components/admin/clients/delete-client-button"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ClientDetailPage({ params }: PageProps) {
  const { id } = await params
  const [client, stats, users] = await Promise.all([
    getClientById(id),
    getClientStats(id),
    getClientUsers(id),
  ])

  if (!client) {
    notFound()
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
            <Link href={`/admin/clients/${client.id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </Link>
          </Button>
          <DeleteClientButton
            clientId={client.id}
            clientName={client.name}
            contactsCount={stats?.totalContacts ?? 0}
          />
        </div>
      </div>

      {stats && <ClientStats stats={stats} />}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Información del Cliente</CardTitle>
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
                <p className="text-sm text-muted-foreground">Descripción</p>
                <p className="font-medium">{client.description}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-muted-foreground">Creado</p>
              <p className="font-medium">
                {client.createdAt.toLocaleDateString("es-ES", {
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

      <Card>
        <CardHeader>
          <CardTitle>Usuarios</CardTitle>
          <CardDescription>Usuarios asignados a este cliente</CardDescription>
        </CardHeader>
        <CardContent>
          <ClientUsersList users={users} />
        </CardContent>
      </Card>
    </div>
  )
}
