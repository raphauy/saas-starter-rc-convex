'use client'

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

export default function NewClientPage() {
  const servers = useQuery(api.evolutionServers.list, { includeInactive: false })

  if (!servers) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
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
          <Link href="/admin/clients">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a clientes
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Nuevo Cliente</h1>
          <p className="text-muted-foreground">
            Crea un nuevo cliente en la plataforma.
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informacion del cliente</CardTitle>
          <CardDescription>
            Completa los datos del nuevo cliente
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClientForm mode="create" evolutionServers={mappedServers} />
        </CardContent>
      </Card>
    </div>
  )
}
