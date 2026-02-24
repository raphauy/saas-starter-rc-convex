import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { XCircle } from "lucide-react"
import Link from "next/link"

export function ClientInviteNotFound() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="h-6 w-6 text-destructive" />
        </div>
        <CardTitle className="text-xl font-semibold">
          Invitación no encontrada
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 text-center">
        <p className="text-muted-foreground">
          Esta invitación no existe o el enlace es incorrecto. Por favor,
          verifica el enlace o solicita una nueva invitación.
        </p>

        <Button asChild>
          <Link href="/login">Ir a iniciar sesión</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
