import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getClientById } from "@/services/client-service"
import { getEvolutionServers } from "@/services/evolution-server-service"
import { ClientForm } from "@/components/admin/clients/client-form"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditClientPage({ params }: PageProps) {
  const { id } = await params
  const [client, servers] = await Promise.all([
    getClientById(id),
    getEvolutionServers(false),
  ])

  if (!client) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href={`/admin/clients/${client.id}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al cliente
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Editar Cliente</h1>
          <p className="text-muted-foreground">
            Modifica los datos de {client.name}
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Información del cliente</CardTitle>
          <CardDescription>
            Actualiza los datos del cliente
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClientForm
            mode="edit"
            client={{
              id: client.id,
              name: client.name,
              slug: client.slug,
              description: client.description,
              image: client.image,
              evolutionServerId: client.evolutionServerId,
            }}
            evolutionServers={servers}
          />
        </CardContent>
      </Card>
    </div>
  )
}
