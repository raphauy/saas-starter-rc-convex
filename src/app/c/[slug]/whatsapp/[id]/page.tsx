import { Suspense } from "react"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Smartphone } from "lucide-react"
import { requireClientMember } from "@/lib/client-auth"
import { getWhatsappInstanceById } from "@/services/whatsapp-instance-service"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

interface InstancePageProps {
  params: Promise<{ slug: string; id: string }>
}

function InstancePageSkeleton() {
  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    </main>
  )
}

async function InstanceContent({ params }: InstancePageProps) {
  const { slug, id } = await params

  await requireClientMember(slug)

  const instance = await getWhatsappInstanceById(id)

  if (!instance) {
    notFound()
  }

  return (
    <main className="flex-1 overflow-auto bg-background p-4 md:rounded-tl-xl md:border-l md:border-t md:mt-2 md:ml-2">
      <div className="mx-auto max-w-4xl space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/c/${slug}/whatsapp`}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Volver a WhatsApp
          </Link>
        </Button>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <div>
                <CardTitle>{(instance as Record<string, unknown>).name as string}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {(instance as Record<string, unknown>).phoneNumber as string || "Sin número asignado"}
                </p>
              </div>
            </div>
            <Badge variant={(instance as Record<string, unknown>).isActive ? "default" : "secondary"}>
              {(instance as Record<string, unknown>).isActive ? "Activa" : "Inactiva"}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-muted-foreground">Estado de conexión</p>
                <p className="mt-1 text-lg font-semibold">
                  Placeholder
                </p>
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium text-muted-foreground">Instancia</p>
                <p className="mt-1 text-lg font-semibold">
                  {(instance as Record<string, unknown>).instanceName as string || "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

export default function InstancePage({ params }: InstancePageProps) {
  return (
    <Suspense fallback={<InstancePageSkeleton />}>
      <InstanceContent params={params} />
    </Suspense>
  )
}
