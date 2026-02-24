import Link from "next/link"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getEvolutionServers } from "@/services/evolution-server-service"
import { ServersTable } from "@/components/admin/evolution-servers/servers-table"

export default async function AdminEvolutionServersPage() {
  const servers = await getEvolutionServers()

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Servidores Evolution</h1>
          <p className="text-muted-foreground">
            Gestiona los servidores de WhatsApp.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/evolution-servers/new">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Servidor
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Servidores</CardTitle>
          <CardDescription>
            Servidores Evolution API registrados en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ServersTable servers={servers} />
        </CardContent>
      </Card>
    </div>
  )
}
