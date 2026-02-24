import { Suspense } from "react"
import Link from "next/link"
import { requireClientMember } from "@/lib/client-auth"
import { getInstancesForClient } from "@/services/whatsapp-instance-service"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Smartphone } from "lucide-react"

interface WhatsappPageProps {
  params: Promise<{ slug: string }>
}

function WhatsappPageSkeleton() {
  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp</h1>
          <p className="text-muted-foreground">
            Gestiona las conexiones de WhatsApp de tu negocio
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-lg" />
          ))}
        </div>
      </div>
    </main>
  )
}

async function WhatsappContent({ slug }: { slug: string }) {
  const { client } = await requireClientMember(slug)

  const instances = await getInstancesForClient(client.id)

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">WhatsApp</h1>
          <p className="text-muted-foreground">
            Gestiona las conexiones de WhatsApp de tu negocio
          </p>
        </div>

        {(instances as unknown[]).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
              <Smartphone className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="mt-4 text-xl font-semibold">No hay instancias de WhatsApp</h2>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Contacta al administrador para configurar una instancia de WhatsApp
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(instances as Record<string, unknown>[]).map((instance) => (
              <Link key={instance.id as string} href={`/c/${slug}/whatsapp/${instance.id}`}>
                <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base font-medium">
                      {instance.name as string}
                    </CardTitle>
                    <Badge variant={(instance.isActive as boolean) ? "default" : "secondary"}>
                      {(instance.isActive as boolean) ? "Activa" : "Inactiva"}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Smartphone className="h-4 w-4" />
                      <span>{(instance.phoneNumber as string) || "Sin numero asignado"}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

export default async function WhatsappPage({ params }: WhatsappPageProps) {
  const { slug } = await params

  return (
    <Suspense fallback={<WhatsappPageSkeleton />}>
      <WhatsappContent slug={slug} />
    </Suspense>
  )
}
