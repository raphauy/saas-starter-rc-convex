'use client'

import { useParams } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ClientSettingsForm } from '@/components/client/client-settings-form'
import { Loader2 } from 'lucide-react'

export default function SettingsPage() {
  const { slug } = useParams<{ slug: string }>()
  const client = useQuery(api.clients.getBySlug, { slug })

  if (client === undefined) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    )
  }

  if (!client) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <p className="text-muted-foreground">Cliente no encontrado</p>
      </main>
    )
  }

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configuracion</h1>
          <p className="text-muted-foreground">
            Configura las opciones del cliente
          </p>
        </div>

        <ClientSettingsForm
          client={{
            id: client._id,
            name: client.name,
            slug: client.slug,
            description: client.description ?? null,
            image: client.image ?? null,
          }}
        />
      </div>
    </main>
  )
}
