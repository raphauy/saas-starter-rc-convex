import { requireClientAdmin } from "@/lib/client-auth"
import { getClientBySlug } from "@/services/client-service"
import { ClientSettingsForm } from "@/components/client/client-settings-form"

interface SettingsPageProps {
  params: Promise<{ slug: string }>
}

export default async function SettingsPage({ params }: SettingsPageProps) {
  const { slug } = await params
  const { client: authClient } = await requireClientAdmin(slug)

  // Fetch full client to get description and image
  const fullClient = await getClientBySlug(slug)

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>
          <p className="text-muted-foreground">
            Configura las opciones del cliente
          </p>
        </div>

        <ClientSettingsForm
          client={{
            id: authClient.id,
            name: authClient.name,
            slug: authClient.slug,
            description: fullClient?.description ?? null,
            image: fullClient?.image ?? null,
          }}
        />
      </div>
    </main>
  )
}
