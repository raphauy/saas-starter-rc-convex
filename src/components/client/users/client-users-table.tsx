"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { RoleBadge } from "./role-badge"
import { MoreHorizontal, Pencil, Trash2, ShieldCheck, ShieldOff } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { toast } from "sonner"
import {
  updateClientUserRoleAction,
  removeClientUserAction,
} from "@/app/c/[slug]/users/actions"

interface ClientUser {
  id: string
  userId: string
  role: "admin" | "operator"
  createdAt: Date
  user: {
    id: string
    email: string
    name: string | null
    image: string | null
    isActive: boolean
  }
}

interface ClientUsersTableProps {
  users: ClientUser[]
  slug: string
  currentUserId: string
  isAdmin: boolean
  adminCount: number
}

export function ClientUsersTable({
  users,
  slug,
  currentUserId,
  isAdmin,
  adminCount,
}: ClientUsersTableProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean
    user: ClientUser | null
  }>({ open: false, user: null })

  const handleRoleChange = async (
    clientUser: ClientUser,
    newRole: "admin" | "operator"
  ) => {
    if (clientUser.role === newRole) return

    if (clientUser.userId === currentUserId && newRole === "operator") {
      toast.error("No puedes cambiar tu propio rol de administrador")
      return
    }

    if (clientUser.role === "admin" && newRole === "operator" && adminCount <= 1) {
      toast.error("No puedes quitar el rol de admin al ultimo administrador")
      return
    }

    setIsLoading(true)

    try {
      const result = await updateClientUserRoleAction(slug, clientUser.id, newRole)

      if (result.success) {
        toast.success(
          `Rol actualizado a ${newRole === "admin" ? "Administrador" : "Operador"}`
        )
        router.refresh()
      } else {
        toast.error(result.error || "Error al actualizar el rol")
      }
    } catch {
      toast.error("Error al actualizar el rol")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteDialog.user) return

    const clientUser = deleteDialog.user

    setIsLoading(true)

    try {
      const result = await removeClientUserAction(slug, clientUser.id)

      if (result.success) {
        toast.success("Usuario eliminado del cliente")
        router.refresh()
      } else {
        toast.error(result.error || "Error al eliminar el usuario")
      }
    } catch {
      toast.error("Error al eliminar el usuario")
    } finally {
      setIsLoading(false)
      setDeleteDialog({ open: false, user: null })
    }
  }

  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    }
    return email.slice(0, 2).toUpperCase()
  }

  const canModifyUser = (clientUser: ClientUser) => {
    if (!isAdmin) return false
    if (clientUser.userId === currentUserId) return false
    return true
  }

  const canDeleteUser = (clientUser: ClientUser) => {
    if (!isAdmin) return false
    if (clientUser.userId === currentUserId) return false
    if (clientUser.role === "admin" && adminCount <= 1) return false
    return true
  }

  return (
    <>
      <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Miembro desde</TableHead>
              {isAdmin && <TableHead className="w-[70px]"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isAdmin ? 4 : 3}
                  className="h-24 text-center text-muted-foreground"
                >
                  No hay usuarios en este cliente
                </TableCell>
              </TableRow>
            ) : (
              users.map((clientUser) => (
                <TableRow key={clientUser.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={clientUser.user.image ?? undefined} />
                        <AvatarFallback className="text-xs">
                          {getInitials(clientUser.user.name, clientUser.user.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {clientUser.user.name || clientUser.user.email}
                          {clientUser.userId === currentUserId && (
                            <span className="ml-2 text-xs text-muted-foreground">
                              (tu)
                            </span>
                          )}
                        </span>
                        {clientUser.user.name && (
                          <span className="text-sm text-muted-foreground">
                            {clientUser.user.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <RoleBadge role={clientUser.role} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDistanceToNow(new Date(clientUser.createdAt), {
                      addSuffix: true,
                      locale: es,
                    })}
                  </TableCell>
                  {isAdmin && (
                    <TableCell>
                      {(canModifyUser(clientUser) || canDeleteUser(clientUser)) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              className="h-8 w-8 p-0"
                              disabled={isLoading}
                            >
                              <span className="sr-only">Abrir menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canModifyUser(clientUser) && (
                              <>
                                {clientUser.role === "operator" ? (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleRoleChange(clientUser, "admin")
                                    }
                                  >
                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                    Hacer administrador
                                  </DropdownMenuItem>
                                ) : (
                                  adminCount > 1 && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleRoleChange(clientUser, "operator")
                                      }
                                    >
                                      <ShieldOff className="mr-2 h-4 w-4" />
                                      Hacer operador
                                    </DropdownMenuItem>
                                  )
                                )}
                                <DropdownMenuItem
                                  onClick={() =>
                                    router.push(
                                      `/c/${slug}/users/${clientUser.id}/edit`
                                    )
                                  }
                                >
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Editar
                                </DropdownMenuItem>
                              </>
                            )}
                            {canDeleteUser(clientUser) && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() =>
                                    setDeleteDialog({ open: true, user: clientUser })
                                  }
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Eliminar del cliente
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, user: deleteDialog.user })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar usuario del cliente</AlertDialogTitle>
            <AlertDialogDescription>
              Estas seguro de que deseas eliminar a{" "}
              <strong>
                {deleteDialog.user?.user.name || deleteDialog.user?.user.email}
              </strong>{" "}
              de este cliente? El usuario perdera acceso a este cliente pero su
              cuenta no sera eliminada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
