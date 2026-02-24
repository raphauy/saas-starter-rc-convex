"use client"

import { useState } from "react"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Shield, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

interface InviteValidProps {
  invitation: {
    id: string
    token: string
    email: string
    invitedBy: {
      name: string | null
      email: string
    }
    expiresAt: Date
  }
}

export function InviteValid({
  invitation,
}: InviteValidProps) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const acceptInvitation = useMutation(api.invitations.accept)

  const formatDate = (date: Date) => {
    const diffInDays = Math.ceil(
      (new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    )
    if (diffInDays <= 0) return "Expira hoy"
    if (diffInDays === 1) return "Expira ma\u00f1ana"
    return `Expira en ${diffInDays} d\u00edas`
  }

  const handleAccept = async () => {
    setIsLoading(true)

    try {
      await acceptInvitation({ token: invitation.token })
      toast.success("Invitaci\u00f3n aceptada. Ahora eres superadmin.")
      router.push("/admin")
    } catch (error) {
      console.error("Error accepting invitation:", error)
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al aceptar la invitaci\u00f3n"
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Shield className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-xl font-semibold">
          {"Invitaci\u00f3n de Superadmin"}
        </CardTitle>
        <CardDescription>
          Has sido invitado a ser superadmin
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3 rounded-lg bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Rol:
            </span>
            <Badge variant="default">
              <Shield className="mr-1 h-3 w-3" />
              Superadmin
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Invitado por:
            </span>
            <span className="text-sm">
              {invitation.invitedBy.name || invitation.invitedBy.email}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Validez:
            </span>
            <span className="text-sm text-amber-600">
              {formatDate(invitation.expiresAt)}
            </span>
          </div>
        </div>

        <div>
          <p className="text-sm text-muted-foreground">
            {"Como superadmin tendr\u00e1s acceso completo al panel de administraci\u00f3n y podr\u00e1s gestionar clientes, servidores y usuarios en la plataforma."}
          </p>
        </div>

        <Button onClick={handleAccept} disabled={isLoading} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Aceptando...
            </>
          ) : (
            <>
              <Shield className="mr-2 h-4 w-4" />
              {"Aceptar invitaci\u00f3n"}
            </>
          )}
        </Button>

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            {"Al aceptar esta invitaci\u00f3n, tendr\u00e1s acceso de administrador a la plataforma."}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
