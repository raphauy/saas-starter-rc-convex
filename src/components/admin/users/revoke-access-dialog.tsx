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
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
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

  const updateUser = useMutation(api.users.updateUser)

  const handleRevoke = async () => {
    if (!user) return

    setIsRevoking(true)
    try {
      await updateUser({
        userId: user.id as Id<"users">,
        role: null,
      })
      toast.success(`Se revoco el acceso superadmin de ${user.name || user.email}`)
      onSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error")
    }

    setIsRevoking(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revocar acceso superadmin</AlertDialogTitle>
          <AlertDialogDescription>
            Esta accion revocara el acceso de superadmin a{" "}
            <strong>{user?.name || user?.email}</strong>. El usuario ya no podra
            acceder al panel de administracion.
            {(user?._count?.clients ?? 0) > 0 && (
              <>
                <br />
                <br />
                El usuario seguira teniendo acceso a los clientes donde este asignado.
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
