import Link from "next/link"
import { notFound } from "next/navigation"
import { requireClientAdmin } from "@/lib/client-auth"
import { getClientUsers, countClientAdmins } from "@/services/client-user-service"
import { ClientUserEditForm } from "@/components/client/users/client-user-edit-form"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft } from "lucide-react"

interface EditUserPageProps {
  params: Promise<{ slug: string; id: string }>
}

export default async function EditUserPage({ params }: EditUserPageProps) {
  const { slug, id } = await params
  const { session, client } = await requireClientAdmin(slug)

  const [users, adminCount] = await Promise.all([
    getClientUsers(client.id),
    countClientAdmins(client.id),
  ])

  const clientUser = users.find((u) => u.id === id)

  if (!clientUser) {
    notFound()
  }

  const isLastAdmin = clientUser.role === "admin" && adminCount <= 1
  const isSelf = clientUser.userId === session.user.id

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
              Modificar el rol de {clientUser.user.name || clientUser.user.email}
            </p>
          </div>
        </div>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Información del usuario</CardTitle>
            <CardDescription>
              Gestiona el rol y permisos del usuario en {client.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClientUserEditForm
              slug={slug}
              clientUserId={clientUser.id}
              currentRole={clientUser.role}
              user={{
                id: clientUser.user.id,
                email: clientUser.user.email,
                name: clientUser.user.name,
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
