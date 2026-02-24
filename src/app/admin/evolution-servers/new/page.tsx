import Link from "next/link"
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
import { ServerForm } from "@/components/admin/evolution-servers/server-form"

export default function NewEvolutionServerPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href="/admin/evolution-servers">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a servidores
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Nuevo Servidor</h1>
          <p className="text-muted-foreground">
            Registra un nuevo servidor Evolution API.
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Datos del servidor</CardTitle>
          <CardDescription>
            Completa la informacion de conexion al servidor Evolution.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ServerForm mode="create" />
        </CardContent>
      </Card>
    </div>
  )
}
