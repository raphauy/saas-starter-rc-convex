'use client'

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Plus, Loader2 } from "lucide-react"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { UsersTable } from "@/components/admin/users/users-table"
import { PendingInvitations } from "@/components/admin/users/pending-invitations"

export default function AdminUsersPage() {
  const users = useQuery(api.users.list)
  const currentUser = useQuery(api.users.currentUser)
  const invitations = useQuery(api.invitations.list)

  if (!users || !currentUser || invitations === undefined) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  const pendingInvitations = invitations.filter((inv) => !inv.acceptedAt && inv.expiresAt > Date.now())

  const mappedUsers = users.map((u) => ({
    id: u._id,
    email: u.email ?? '',
    name: u.name ?? null,
    image: u.image ?? null,
    role: u.role ?? null,
    isOnboarded: u.isOnboarded ?? false,
    isActive: u.isActive !== false,
    createdAt: new Date(u._creationTime),
    _count: { clients: 0 },
    clients: [] as { role: "admin" | "operator"; client: { id: string; name: string; slug: string } }[],
  }))

  const mappedInvitations = pendingInvitations.map((inv) => ({
    id: inv._id,
    email: inv.email,
    name: inv.name ?? null,
    expiresAt: new Date(inv.expiresAt),
    createdAt: new Date(inv._creationTime),
    invitedBy: {
      id: inv.invitedBy?._id ?? "",
      name: inv.invitedBy?.name ?? null,
      email: inv.invitedBy?.email ?? "",
    },
  }))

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

      {mappedInvitations.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Invitaciones Pendientes</CardTitle>
              <CardDescription>
                Invitaciones enviadas que aun no han sido aceptadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PendingInvitations invitations={mappedInvitations} />
            </CardContent>
          </Card>
          <Separator />
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Lista de Usuarios ({mappedUsers.length})</CardTitle>
          <CardDescription>
            Todos los usuarios registrados en la plataforma
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <UsersTable users={mappedUsers} currentUserId={currentUser._id} />
        </CardContent>
      </Card>
    </div>
  )
}
