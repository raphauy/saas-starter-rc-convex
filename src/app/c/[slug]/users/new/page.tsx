import Link from "next/link"
import { requireClientAdmin } from "@/lib/client-auth"
import { ClientUserInviteForm } from "@/components/client/users/client-user-invite-form"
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

interface NewUserPageProps {
  params: Promise<{ slug: string }>
}

export default async function NewUserPage({ params }: NewUserPageProps) {
  const { slug } = await params
  const { client } = await requireClientAdmin(slug)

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
              Envía una invitación para unirse a {client.name}
            </p>
          </div>
        </div>

        <Separator />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detalles de la invitación</CardTitle>
            <CardDescription>
              Completa la información del usuario que deseas invitar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ClientUserInviteForm slug={slug} clientName={client.name} />
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
