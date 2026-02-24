import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllClients } from "@/services/client-service"
import { ClientsTable } from "@/components/admin/clients/clients-table"
import { ClientsPageHeader } from "@/components/admin/clients/clients-page-header"

export default async function AdminClientsPage() {
  const clients = await getAllClients()

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <ClientsPageHeader />

      <Card>
        <CardHeader>
          <CardTitle>Lista de Clientes</CardTitle>
          <CardDescription>
            Clientes registrados en el sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ClientsTable clients={clients} />
        </CardContent>
      </Card>
    </div>
  )
}
