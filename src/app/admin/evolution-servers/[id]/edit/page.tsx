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
import { getEvolutionServerById } from "@/services/evolution-server-service"
import { ServerForm } from "@/components/admin/evolution-servers/server-form"

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function EditEvolutionServerPage({ params }: PageProps) {
  const { id } = await params
  const server = await getEvolutionServerById(id)

  if (!server) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href={`/admin/evolution-servers/${server.id}`}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al servidor
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Editar Servidor</h1>
          <p className="text-muted-foreground">
            Modifica la configuración de {server.name}
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Configuración del servidor</CardTitle>
          <CardDescription>
            Actualiza los datos de conexión del servidor
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ServerForm
            mode="edit"
            server={{
              id: server.id,
              name: server.name,
              url: server.url,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
