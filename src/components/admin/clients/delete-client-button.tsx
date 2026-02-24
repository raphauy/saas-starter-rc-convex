'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { Trash2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'

interface DeleteClientButtonProps {
  clientId: string
  clientName: string
  contactsCount: number
}

export function DeleteClientButton({
  clientId,
  clientName,
  contactsCount,
}: DeleteClientButtonProps) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const removeClient = useMutation(api.clients.remove)

  const canDelete = contactsCount === 0

  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      await removeClient({ clientId: clientId as Id<"clients"> })
      toast.success(`Cliente "${clientName}" eliminado`)
      router.push('/admin/clients')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error al eliminar')
      setOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" disabled={!canDelete}>
          <Trash2 className="mr-2 h-4 w-4" />
          Eliminar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar cliente</AlertDialogTitle>
          <AlertDialogDescription>
            {canDelete ? (
              <>
                Estas seguro de que deseas eliminar el cliente{' '}
                <strong>{clientName}</strong>? Esta accion eliminara todos sus
                datos y no se puede deshacer.
              </>
            ) : (
              <>
                No se puede eliminar el cliente <strong>{clientName}</strong>{' '}
                porque tiene <strong>{contactsCount}</strong>{' '}
                {contactsCount === 1 ? 'contacto' : 'contactos'}. Elimina los
                contactos primero.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting || !canDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
