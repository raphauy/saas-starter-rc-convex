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
import { MoreHorizontal, X, Clock } from "lucide-react"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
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

  const removeInvitation = useMutation(api.invitations.remove)

  const handleCancel = async () => {
    if (!invitationToCancel) return

    setIsCanceling(true)
    try {
      await removeInvitation({ invitationId: invitationToCancel.id as Id<"superadminInvitations"> })
      toast.success("Invitacion cancelada")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error")
    }

    setIsCanceling(false)
    setCancelDialogOpen(false)
    setInvitationToCancel(null)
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
                        ? "Expira manana"
                        : `En ${daysLeft} dias`}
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
                        className="text-destructive"
                        onClick={() => {
                          setInvitationToCancel(invitation)
                          setCancelDialogOpen(true)
                        }}
                      >
                        <X className="mr-2 h-4 w-4" />
                        Cancelar invitacion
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
            <AlertDialogTitle>Cancelar invitacion</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion cancelara la invitacion enviada a{" "}
              <strong>{invitationToCancel?.email}</strong>. El usuario ya no
              podra usar el enlace de invitacion.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCanceling}>Mantener</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={isCanceling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isCanceling ? "Cancelando..." : "Cancelar invitacion"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
