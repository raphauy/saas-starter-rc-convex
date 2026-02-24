import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle } from "lucide-react"
import Link from "next/link"

interface InviteAlreadyAcceptedProps {
  invitation: {
    email: string
    invitedBy: {
      name: string | null
      email: string
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function InviteAlreadyAccepted({ invitation }: InviteAlreadyAcceptedProps) {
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
          Esta invitación ya ha sido aceptada. Si ya tienes acceso,
          puedes iniciar sesión para acceder al panel de administración.
        </p>

        <Button asChild>
          <Link href="/login">Iniciar sesión</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
