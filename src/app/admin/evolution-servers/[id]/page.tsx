'use client'

import { useParams } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Pencil, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'

export default function EvolutionServerDetailPage() {
  const params = useParams()
  const id = params.id as Id<"evolutionServers">

  const server = useQuery(api.evolutionServers.getById, { serverId: id })

  if (server === undefined) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (server === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Servidor no encontrado</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/admin/evolution-servers">
              <ChevronLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold tracking-tight">{server.name}</h1>
              <Badge variant={server.isActive ? "default" : "secondary"}>
                {server.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <p className="text-muted-foreground">Detalles del servidor Evolution API</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href={`/admin/evolution-servers/${server._id}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />
              Editar
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Informacion del Servidor</CardTitle>
            <CardDescription>Configuracion actual del servidor</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Nombre</p>
              <p className="font-medium">{server.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">URL</p>
              <p className="font-medium">{server.url}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">API Key</p>
              <p className="font-medium font-mono">????????????????</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Creado</p>
              <p className="font-medium">
                {new Date(server._creationTime).toLocaleDateString("es-ES", {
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
            <CardTitle>Estadisticas</CardTitle>
            <CardDescription>Uso del servidor</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Clientes asignados</p>
              <p className="text-2xl font-bold">{server._count?.clients ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
