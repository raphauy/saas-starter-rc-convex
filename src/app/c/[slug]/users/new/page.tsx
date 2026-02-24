'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ClientUserInviteForm } from '@/components/client/users/client-user-invite-form'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function NewUserPage() {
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

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
            <Link href={`/c/${slug}/users`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a usuarios
            </Link>
          </Button>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Invitar usuario</h1>
            <p className="text-muted-foreground">
              Envia una invitacion para unirse a {client?.name}
            </p>
          </div>
        </div>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detalles de la invitacion</CardTitle>
            <CardDescription>
              Completa la informacion del usuario que deseas invitar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClientUserInviteForm slug={slug} clientName={client?.name ?? ''} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
