import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle } from "lucide-react"
import Link from "next/link"

interface ClientInviteAlreadyAcceptedProps {
  invitation: {
    email: string
    client: {
      name: string
      slug: string
    }
    invitedBy: {
      name: string | null
      email: string
    }
  }
}

export function ClientInviteAlreadyAccepted({ invitation }: ClientInviteAlreadyAcceptedProps) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
          <CheckCircle className="h-6 w-6 text-green-600" />
        </div>
        <CardTitle className="text-xl font-semibold">
          Invitación ya aceptada
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 text-center">
        <p className="text-muted-foreground">
          Esta invitación para <strong>{invitation.client.name}</strong> ya
          ha sido aceptada. Si ya tienes acceso, puedes ir directamente
          al panel del cliente.
        </p>

        <div className="flex flex-col gap-2">
          <Button asChild>
            <Link href={`/c/${invitation.client.slug}`}>
              Ir a {invitation.client.name}
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/login">Iniciar sesión</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
