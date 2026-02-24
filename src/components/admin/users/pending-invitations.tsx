"use client"

import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import { MoreHorizontal, Mail, X, Clock } from "lucide-react"
import { cancelInvitationAction, resendInvitationAction } from "@/app/admin/users/actions"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"

interface Invitation {
  id: string
  email: string
  name: string | null
  expiresAt: Date
  createdAt: Date
  invitedBy: {
    id: string
    name: string | null
    email: string
  }
}

interface PendingInvitationsProps {
  invitations: Invitation[]
}

export function PendingInvitations({ invitations }: PendingInvitationsProps) {
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [invitationToCancel, setInvitationToCancel] = useState<Invitation | null>(null)
  const [isCanceling, setIsCanceling] = useState(false)
  const [isResending, setIsResending] = useState<string | null>(null)

  const handleCancel = async () => {
    if (!invitationToCancel) return

    setIsCanceling(true)
    const result = await cancelInvitationAction(invitationToCancel.id)

    if (result.success) {
      toast.success("Invitación cancelada")
    } else {
      toast.error(result.error)
    }

    setIsCanceling(false)
    setCancelDialogOpen(false)
    setInvitationToCancel(null)
  }

  const handleResend = async (invitation: Invitation) => {
    setIsResending(invitation.id)
    const result = await resendInvitationAction(invitation.id)

    if (result.success) {
      toast.success("Invitación reenviada")
    } else {
      toast.error(result.error)
    }

    setIsResending(null)
  }

  const getDaysUntilExpiry = (expiresAt: Date) => {
    const diff = new Date(expiresAt).getTime() - new Date().getTime()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return days
  }

  if (invitations.length === 0) {
    return null
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Invitado por</TableHead>
            <TableHead>Expira</TableHead>
            <TableHead>Enviado</TableHead>
            <TableHead className="w-[70px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.map((invitation) => {
            const daysLeft = getDaysUntilExpiry(invitation.expiresAt)
            const isExpiringSoon = daysLeft <= 2

            return (
              <TableRow key={invitation.id}>
                <TableCell className="font-medium">
                  {invitation.name}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span>{invitation.email}</span>
                    <Badge variant="outline" className="text-xs">
                      <Clock className="mr-1 h-3 w-3" />
                      Pendiente
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {invitation.invitedBy.name || invitation.invitedBy.email}
                </TableCell>
                <TableCell>
                  <span
                    className={
                      isExpiringSoon ? "text-amber-600" : "text-muted-foreground"
                    }
                  >
                    {daysLeft <= 0
                      ? "Expira hoy"
                      : daysLeft === 1
                        ? "Expira mañana"
                        : `En ${daysLeft} días`}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(invitation.createdAt), {
                    addSuffix: true,
                    locale: es,
                  })}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Acciones</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        disabled={isResending === invitation.id}
                        onClick={() => handleResend(invitation)}
                      >
                        <Mail className="mr-2 h-4 w-4" />
                        {isResending === invitation.id
                          ? "Reenviando..."
                          : "Reenviar invitación"}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => {
                          setInvitationToCancel(invitation)
                          setCancelDialogOpen(true)
                        }}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancelar invitación
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar invitación</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción cancelará la invitación enviada a{" "}
              <strong>{invitationToCancel?.email}</strong>. El usuario ya no
              podrá usar el enlace de invitación.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCanceling}>Mantener</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={isCanceling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isCanceling ? "Cancelando..." : "Cancelar invitación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
