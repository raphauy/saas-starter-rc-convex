'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { ClientUsersTable } from '@/components/client/users/client-users-table'
import { PendingInvitationsList } from '@/components/client/users/pending-invitations-list'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { UserPlus, Loader2 } from 'lucide-react'

export default function UsersPage() {
  const { slug } = useParams<{ slug: string }>()

  const myRole = useQuery(api.clientUsers.getMyRoleInClient, { slug })
  const clientUsers = useQuery(api.clientUsers.listByClient, { slug })
  const client = useQuery(api.clients.getBySlug, { slug })
  const pendingInvitations = useQuery(
    api.clientUserInvitations.listByClient,
    myRole?.isAdmin ? { slug } : 'skip'
  )

  if (myRole === undefined || clientUsers === undefined || client === undefined) {
    return (
      <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
              <Skeleton className="h-5 w-64" />
            </div>
            <Skeleton className="h-10 w-36" />
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-1">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-4 w-48" />
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-6 w-20 rounded-full" />
                      <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    )
  }

  const isAdmin = myRole.isAdmin
  const adminCount = (clientUsers ?? []).filter((cu) => cu.role === 'admin').length

  // Map Convex data to component format
  const usersForTable = (clientUsers ?? []).map((cu) => ({
    id: cu._id,
    userId: cu.user?._id ?? '',
    role: cu.role as 'admin' | 'operator',
    createdAt: new Date(cu._creationTime),
    user: {
      id: cu.user?._id ?? '',
      email: cu.user?.email ?? '',
      name: cu.user?.name ?? null,
      image: cu.user?.image ?? null,
      isActive: cu.user?.isActive ?? true,
    },
  }))

  const invitationsForList = (pendingInvitations ?? [])
    .filter((inv) => !inv.acceptedAt && inv.expiresAt > Date.now())
    .map((inv) => ({
      id: inv._id,
      email: inv.email,
      name: inv.name ?? null,
      token: inv.token,
      role: inv.role as 'admin' | 'operator',
      expiresAt: new Date(inv.expiresAt),
      createdAt: new Date(inv._creationTime),
      invitedBy: {
        id: inv.invitedBy?._id ?? '',
        name: inv.invitedBy?.name ?? null,
        email: inv.invitedBy?.email ?? '',
      },
    }))

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
            <p className="text-muted-foreground">
              Gestiona los usuarios y permisos de {client?.name}
            </p>
          </div>
          {isAdmin && (
            <Button asChild>
              <Link href={`/c/${slug}/users/new`}>
                <UserPlus className="mr-2 h-4 w-4" />
                Invitar usuario
              </Link>
            </Button>
          )}
        </div>

        {isAdmin && invitationsForList.length > 0 && (
          <>
            <PendingInvitationsList invitations={invitationsForList} slug={slug} />
            <Separator />
          </>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Miembros del equipo ({usersForTable.length})
            </CardTitle>
            <CardDescription>
              Gestiona los roles y permisos de los usuarios
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ClientUsersTable
              users={usersForTable}
              slug={slug}
              currentUserId={myRole.userId}
              isAdmin={isAdmin}
              adminCount={adminCount}
            />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
