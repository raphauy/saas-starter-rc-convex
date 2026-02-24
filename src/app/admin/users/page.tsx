import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Plus } from "lucide-react"
import { getUsers } from "@/services/user-service"
import { getPendingSuperadminInvitations } from "@/services/invitation-service"
import { auth } from "@/lib/auth"
import { UsersTable } from "@/components/admin/users/users-table"
import { PendingInvitations } from "@/components/admin/users/pending-invitations"

export default async function AdminUsersPage() {
  const session = await auth()
  const [users, pendingInvitations] = await Promise.all([
    getUsers(),
    getPendingSuperadminInvitations(),
  ])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
          <p className="text-muted-foreground">Gestiona los usuarios de la plataforma</p>
        </div>
        <Button asChild>
          <Link href="/admin/users/new">
            <Plus className="mr-2 h-4 w-4" />
            Invitar Superadmin
          </Link>
        </Button>
      </div>

      {pendingInvitations.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Invitaciones Pendientes</CardTitle>
              <CardDescription>
                Invitaciones enviadas que aún no han sido aceptadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PendingInvitations invitations={pendingInvitations} />
            </CardContent>
          </Card>
          <Separator />
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Lista de Usuarios ({users.length})</CardTitle>
          <CardDescription>
            Todos los usuarios registrados en la plataforma
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <UsersTable users={users} currentUserId={session?.user?.id || ""} />
        </CardContent>
      </Card>
    </div>
  )
}
