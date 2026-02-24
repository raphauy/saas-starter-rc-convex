import { Suspense } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllWhatsappInstances } from "@/services/whatsapp-instance-service"
import { InstancesTable } from "@/components/admin/whatsapp-instances/instances-table"
import { InstancesTableSkeleton } from "./components/instances-table-skeleton"

async function InstancesTableContent() {
  const instances = await getAllWhatsappInstances()
  return <InstancesTable instances={instances} />
}

export default function AdminWhatsappInstancesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Instancias WhatsApp</h1>
        <p className="text-muted-foreground">
          Vista global de todas las instancias WhatsApp de los clientes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Todas las Instancias</CardTitle>
          <CardDescription>
            Instancias de WhatsApp configuradas en todos los clientes.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Suspense fallback={<InstancesTableSkeleton />}>
            <InstancesTableContent />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  )
}
