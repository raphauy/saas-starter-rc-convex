"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { RoleBadge } from "./role-badge"
import { Mail, X, Clock, Send, Copy, Check } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { toast } from "sonner"
import {
  cancelClientInvitationAction,
} from "@/app/c/[slug]/users/actions"

interface PendingInvitation {
  id: string
  email: string
  name: string | null
  token: string
  role: "admin" | "operator"
  expiresAt: Date
  createdAt: Date
  invitedBy: {
    id: string
    name: string | null
    email: string
  }
}

interface PendingInvitationsListProps {
  invitations: PendingInvitation[]
  slug: string
}

export function PendingInvitationsList({
  invitations,
  slug,
}: PendingInvitationsListProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [cancelDialog, setCancelDialog] = useState<{
    open: boolean
    invitation: PendingInvitation | null
  }>({ open: false, invitation: null })

  const getInviteUrl = (token: string) => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/invite/client/${token}`
    }
    return `/invite/client/${token}`
  }

  const handleCopyLink = async (invitation: PendingInvitation) => {
    const url = getInviteUrl(invitation.token)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(invitation.id)
      toast.success("Link copiado al portapapeles")
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      toast.error("Error al copiar el link")
    }
  }

  const handleCancel = async () => {
    if (!cancelDialog.invitation) return

    setIsLoading(cancelDialog.invitation.id)

    try {
      const result = await cancelClientInvitationAction(
        slug,
        cancelDialog.invitation.id
      )

      if (result.success) {
        toast.success("Invitación cancelada")
        router.refresh()
      } else {
        toast.error(result.error || "Error al cancelar la invitación")
      }
    } catch {
      toast.error("Error al cancelar la invitación")
    } finally {
      setIsLoading(null)
      setCancelDialog({ open: false, invitation: null })
    }
  }

  if (invitations.length === 0) {
    return null
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Send className="h-4 w-4" />
            Invitaciones pendientes
          </CardTitle>
          <CardDescription>
            Usuarios que han sido invitados pero aún no han aceptado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {invitations.map((invitation) => (
              <div
                key={invitation.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{invitation.email}</span>
                      <RoleBadge role={invitation.role} />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        Expira{" "}
                        {formatDistanceToNow(new Date(invitation.expiresAt), {
                          addSuffix: true,
                          locale: es,
                        })}
                      </span>
                      <span>·</span>
                      <span>
                        Invitado por{" "}
                        {invitation.invitedBy.name || invitation.invitedBy.email}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(invitation)}
                    disabled={isLoading === invitation.id}
                  >
                    {copiedId === invitation.id ? (
                      <Check className="mr-1 h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="mr-1 h-3 w-3" />
                    )}
                    {copiedId === invitation.id ? "Copiado" : "Copiar link"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      setCancelDialog({ open: true, invitation })
                    }
                    disabled={isLoading === invitation.id}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={cancelDialog.open}
        onOpenChange={(open) =>
          setCancelDialog({ open, invitation: cancelDialog.invitation })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar invitación</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Estás seguro de que deseas cancelar la invitación para{" "}
              <strong>{cancelDialog.invitation?.email}</strong>? Esta acción no
              puede deshacerse.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!isLoading}>Volver</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={!!isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? "Cancelando..." : "Cancelar invitación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
