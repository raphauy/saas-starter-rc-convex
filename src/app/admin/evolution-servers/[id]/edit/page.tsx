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
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { ServerForm } from "@/components/admin/evolution-servers/server-form"

export default function EditEvolutionServerPage() {
  const params = useParams()
  const id = params.id as Id<"evolutionServers">

  const server = useQuery(api.evolutionServers.getById, { serverId: id })

  if (server === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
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
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href={`/admin/evolution-servers/${server._id}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al servidor
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Editar Servidor</h1>
          <p className="text-muted-foreground">
            Modifica la configuracion de {server.name}
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Configuracion del servidor</CardTitle>
          <CardDescription>
            Actualiza los datos de conexion del servidor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ServerForm
            mode="edit"
            server={{
              id: server._id,
              name: server.name,
              url: server.url,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
