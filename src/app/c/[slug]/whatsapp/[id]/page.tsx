'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ChevronLeft, Smartphone, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Id } from '@/convex/_generated/dataModel'

export default function InstancePage() {
  const { slug, id } = useParams<{ slug: string; id: string }>()

  const instance = useQuery(api.whatsappInstances.getById, {
    slug,
    instanceId: id as Id<"whatsappInstances">,
  })

  if (instance === undefined) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-4xl space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/c/${slug}/whatsapp`}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Volver a WhatsApp
          </Link>
        </Button>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>{instance.name}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {instance.phoneNumber || "Sin numero asignado"}
                </p>
              </div>
            </div>
            <Badge variant={instance.isActive ? "default" : "secondary"}>
              {instance.isActive ? "Activa" : "Inactiva"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-muted-foreground">Estado de conexion</p>
                <p className="mt-1 text-lg font-semibold">
                  Placeholder
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-muted-foreground">Instancia</p>
                <p className="mt-1 text-lg font-semibold">
                  {instance.instanceName || "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
