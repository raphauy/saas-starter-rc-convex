'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ClientUserEditForm } from '@/components/client/users/client-user-edit-form'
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

export default function EditUserPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>()

  const myRole = useQuery(api.clientUsers.getMyRoleInClient, { slug })
  const clientUsers = useQuery(api.clientUsers.listByClient, { slug })
  const client = useQuery(api.clients.getBySlug, { slug })

  if (myRole === undefined || clientUsers === undefined || client === undefined) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </main>
    )
  }

  const clientUser = (clientUsers ?? []).find((u) => u._id === id)

  if (!clientUser) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="mx-auto max-w-2xl space-y-6">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href={`/c/${slug}/users`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a usuarios
            </Link>
          </Button>
          <p className="text-muted-foreground">Usuario no encontrado</p>
        </div>
      </main>
    )
  }

  const adminCount = (clientUsers ?? []).filter((cu) => cu.role === 'admin').length
  const isLastAdmin = clientUser.role === 'admin' && adminCount <= 1
  const isSelf = clientUser.userId === myRole.userId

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
            <h1 className="text-3xl font-bold tracking-tight">Editar usuario</h1>
            <p className="text-muted-foreground">
              Modificar el rol de {clientUser.user?.name || clientUser.user?.email}
            </p>
          </div>
        </div>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Informacion del usuario</CardTitle>
            <CardDescription>
              Gestiona el rol y permisos del usuario en {client?.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClientUserEditForm
              slug={slug}
              clientUserId={clientUser._id}
              currentRole={clientUser.role as 'admin' | 'operator'}
              user={{
                id: clientUser.user?._id ?? '',
                email: clientUser.user?.email ?? '',
                name: clientUser.user?.name ?? null,
              }}
              isLastAdmin={isLastAdmin}
              isSelf={isSelf}
            />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
