'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InstancesTableSkeleton } from "./components/instances-table-skeleton"
import { InstancesTable } from "@/components/admin/whatsapp-instances/instances-table"

export default function AdminWhatsappInstancesPage() {
  const instances = useQuery(api.whatsappInstances.listAll)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Instancias WhatsApp</h1>
        <p className="text-muted-foreground">
          Vista global de todas las instancias WhatsApp de los clientes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Todas las Instancias</CardTitle>
          <CardDescription>
            Instancias de WhatsApp configuradas en todos los clientes.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {instances === undefined ? (
            <InstancesTableSkeleton />
          ) : (
            <InstancesTable instances={instances.map((inst) => ({
              id: inst._id,
              name: inst.name,
              instanceName: inst.instanceName,
              phoneNumber: inst.phoneNumber ?? null,
              profileName: inst.profileName ?? null,
              profilePictureUrl: inst.profilePictureUrl ?? null,
              isActive: inst.isActive,
              client: inst.client
                ? { id: inst.client._id, name: inst.client.name, slug: inst.client.slug }
                : { id: "", name: "Desconocido", slug: "" },
              evolutionServer: inst.evolutionServer
                ? { id: inst.evolutionServer._id, name: inst.evolutionServer.name, url: inst.evolutionServer.url, apiKey: inst.evolutionServer.apiKey }
                : null,
            }))} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
