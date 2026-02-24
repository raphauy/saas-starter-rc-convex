"use client"

import { useState } from "react"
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
import { revokeSuperadminAction } from "@/app/admin/users/actions"
import { toast } from "sonner"

interface User {
  id: string
  email: string
  name: string | null
  _count?: {
    clients: number
  }
}

interface RevokeAccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
  onSuccess: () => void
}

export function RevokeAccessDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: RevokeAccessDialogProps) {
  const [isRevoking, setIsRevoking] = useState(false)

  const handleRevoke = async () => {
    if (!user) return

    setIsRevoking(true)
    const result = await revokeSuperadminAction(user.id)

    if (result.success) {
      toast.success(`Se revocó el acceso superadmin de ${user.name || user.email}`)
      onSuccess()
    } else {
      toast.error(result.error)
    }

    setIsRevoking(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revocar acceso superadmin</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción revocará el acceso de superadmin a{" "}
            <strong>{user?.name || user?.email}</strong>. El usuario ya no podrá
            acceder al panel de administración.
            {(user?._count?.clients ?? 0) > 0 && (
              <>
                <br />
                <br />
                El usuario seguirá teniendo acceso a los clientes donde esté asignado.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isRevoking}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleRevoke}
            disabled={isRevoking}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isRevoking ? "Revocando..." : "Revocar acceso"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
