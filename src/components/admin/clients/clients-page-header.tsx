import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import Link from "next/link"

export function ClientsPageHeader() {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Clientes</h1>
        <p className="text-muted-foreground">Gestiona los clientes de la plataforma.</p>
      </div>
      <Button asChild>
        <Link href="/admin/clients/new">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Cliente
        </Link>
      </Button>
    </div>
  )
}
