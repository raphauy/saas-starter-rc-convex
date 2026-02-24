import { Suspense } from 'react'
import Link from 'next/link'
import { requireClientMember } from '@/lib/client-auth'
import { getClientUsers, countClientAdmins } from '@/services/client-user-service'
import { getPendingClientUserInvitations } from '@/services/client-user-invitation-service'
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
import { UserPlus } from 'lucide-react'

interface UsersPageProps {
  params: Promise<{ slug: string }>
}

function UsersSkeleton() {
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

async function UsersContent({ slug }: { slug: string }) {
  const { session, client, isAdmin } = await requireClientMember(slug)

  const [users, adminCount, pendingInvitations] = await Promise.all([
    getClientUsers(client.id),
    countClientAdmins(client.id),
    isAdmin ? getPendingClientUserInvitations(client.id) : Promise.resolve([]),
  ])

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
            <p className="text-muted-foreground">
              Gestiona los usuarios y permisos de {client.name}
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

        {isAdmin && pendingInvitations.length > 0 && (
          <>
            <PendingInvitationsList invitations={pendingInvitations} slug={slug} />
            <Separator />
          </>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Miembros del equipo ({users.length})
            </CardTitle>
            <CardDescription>
              Gestiona los roles y permisos de los usuarios
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ClientUsersTable
              users={users}
              slug={slug}
              currentUserId={session.user.id}
              isAdmin={isAdmin}
              adminCount={adminCount}
            />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

export default async function UsersPage({ params }: UsersPageProps) {
  const { slug } = await params

  return (
    <Suspense fallback={<UsersSkeleton />}>
      <UsersContent slug={slug} />
    </Suspense>
  )
}
