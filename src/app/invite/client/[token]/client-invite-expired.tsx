import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Clock } from "lucide-react"
import Link from "next/link"

interface ClientInviteExpiredProps {
  invitation: {
    email: string
    client: {
      name: string
    }
    invitedBy: {
      name: string | null
      email: string
    }
  }
}

export function ClientInviteExpired({ invitation }: ClientInviteExpiredProps) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
          <Clock className="h-6 w-6 text-amber-600" />
        </div>
        <CardTitle className="text-xl font-semibold">
          Invitación expirada
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 text-center">
        <p className="text-muted-foreground">
          La invitación para unirte a <strong>{invitation.client.name}</strong> ha
          expirado. Por favor, contacta a{" "}
          <strong>{invitation.invitedBy.name || invitation.invitedBy.email}</strong>{" "}
          para solicitar una nueva invitación.
        </p>

        <Button asChild>
          <Link href="/login">Ir a iniciar sesión</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
