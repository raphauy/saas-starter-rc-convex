"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Building2, Shield, User, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { acceptClientInvitationAction } from "./actions"

interface ClientInviteValidProps {
  invitation: {
    id: string
    token: string
    email: string
    role: "admin" | "operator"
    client: {
      id: string
      name: string
      slug: string
      image: string | null
    }
    invitedBy: {
      name: string | null
      email: string
    }
    expiresAt: Date
  }
  userState: {
    isAuthenticated: boolean
    isCorrectUser: boolean
    hasAccount: boolean
    user: {
      id: string
      email: string
      name?: string | null
    } | null
  }
  session: {
    user: {
      id: string
      email: string
      name?: string | null
    }
  } | null
}

export function ClientInviteValid({
  invitation,
  userState,
}: ClientInviteValidProps) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const formatDate = (date: Date) => {
    const diffInDays = Math.ceil(
      (new Date(date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    )
    if (diffInDays <= 0) return "Expira hoy"
    if (diffInDays === 1) return "Expira mañana"
    return `Expira en ${diffInDays} días`
  }

  const handleAccept = async () => {
    if (!userState.user?.id) {
      toast.error("Error: usuario no encontrado")
      return
    }

    setIsLoading(true)

    try {
      const result = await acceptClientInvitationAction({
        token: invitation.token,
        userId: userState.user.id,
      })

      if (result.success) {
        toast.success(`Te has unido a ${invitation.client.name}`)
        router.push(`/c/${invitation.client.slug}`)
        router.refresh()
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      console.error("Error accepting invitation:", error)
      toast.error("Error al aceptar la invitación")
    } finally {
      setIsLoading(false)
    }
  }

  const roleLabel = invitation.role === "admin" ? "Administrador" : "Operador"
  const RoleIcon = invitation.role === "admin" ? Shield : User

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4">
          {invitation.client.image ? (
            <Avatar className="h-16 w-16">
              <AvatarImage src={invitation.client.image} />
              <AvatarFallback>
                <Building2 className="h-8 w-8" />
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Building2 className="h-8 w-8 text-primary" />
            </div>
          )}
        </div>
        <CardTitle className="text-xl font-semibold">
          Invitación a {invitation.client.name}
        </CardTitle>
        <CardDescription>
          Has sido invitado a unirte como {roleLabel}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="space-y-3 rounded-lg bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Rol:
            </span>
            <Badge variant={invitation.role === "admin" ? "default" : "secondary"}>
              <RoleIcon className="mr-1 h-3 w-3" />
              {roleLabel}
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
            {invitation.role === "admin"
              ? "Como administrador podrás gestionar usuarios, contactos y configuración del equipo."
              : "Como operador podrás gestionar contactos y conversaciones del equipo."}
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
              <RoleIcon className="mr-2 h-4 w-4" />
              Aceptar invitación
            </>
          )}
        </Button>

        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Al aceptar esta invitación, tendrás acceso a {invitation.client.name}.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
