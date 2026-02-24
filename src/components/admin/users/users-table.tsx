"use client"

import { useState } from "react"
import Link from "next/link"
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { MoreHorizontal, Pencil, ShieldCheck, ShieldOff, Trash2, UserCheck, UserX } from "lucide-react"
import { RevokeAccessDialog } from "./revoke-access-dialog"
import { RoleBadge } from "@/components/client/users/role-badge"
import { deleteUserAction, grantSuperadminAction, toggleUserStatusAction } from "@/app/admin/users/actions"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"

interface ClientRole {
  role: "admin" | "operator"
  client: {
    id: string
    name: string
    slug: string
  }
}

interface User {
  id: string
  email: string
  name: string | null
  image: string | null
  role: string | null
  isOnboarded: boolean
  isActive: boolean
  createdAt: Date
  _count: {
    clients: number
  }
  clients: ClientRole[]
}

interface UsersTableProps {
  users: User[]
  currentUserId: string
}

export function UsersTable({ users, currentUserId }: UsersTableProps) {
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false)
  const [userToRevoke, setUserToRevoke] = useState<User | null>(null)
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false)
  const [userToToggle, setUserToToggle] = useState<User | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [isGranting, setIsGranting] = useState<string | null>(null)
  const [isToggling, setIsToggling] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleGrantSuperadmin = async (user: User) => {
    setIsGranting(user.id)
    const result = await grantSuperadminAction(user.id)

    if (result.success) {
      toast.success(`${user.name || user.email} ahora es superadmin`)
    } else {
      toast.error(result.error)
    }
    setIsGranting(null)
  }

  const handleToggleStatus = async () => {
    if (!userToToggle) return

    setIsToggling(true)
    const result = await toggleUserStatusAction(userToToggle.id)

    if (result.success) {
      toast.success(
        userToToggle.isActive
          ? `Usuario ${userToToggle.name || userToToggle.email} desactivado`
          : `Usuario ${userToToggle.name || userToToggle.email} activado`
      )
    } else {
      toast.error(result.error)
    }

    setIsToggling(false)
    setToggleDialogOpen(false)
    setUserToToggle(null)
  }

  const handleDeleteUser = async () => {
    if (!userToDelete) return

    setIsDeleting(true)
    const result = await deleteUserAction(userToDelete.id)

    if (result.success) {
      toast.success(`Usuario ${userToDelete.name || userToDelete.email} eliminado`)
    } else {
      toast.error(result.error)
    }

    setIsDeleting(false)
    setDeleteDialogOpen(false)
    setUserToDelete(null)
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

  if (users.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay usuarios registrados
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Usuario</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Registrado</TableHead>
            <TableHead className="w-[70px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} className={!user.isActive ? "opacity-60" : ""}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image || undefined} />
                    <AvatarFallback className="text-xs">
                      {getInitials(user.name, user.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      {user.name || "Sin nombre"}
                      {user.id === currentUserId && (
                        <span className="text-muted-foreground ml-2 text-xs">(tu)</span>
                      )}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {user.email}
              </TableCell>
              <TableCell>
                {user.role === "superadmin" ? (
                  <RoleBadge role="superadmin" />
                ) : user.clients.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {user.clients.map((cu) => (
                      <div key={cu.client.id} className="flex items-center gap-1">
                        <RoleBadge role={cu.role} className="text-xs" />
                        <span className="text-sm text-muted-foreground">{cu.client.name}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <RoleBadge role="operator" />
                )}
              </TableCell>
              <TableCell>
                <Badge variant={user.isActive ? "default" : "destructive"}>
                  {user.isActive ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {formatDistanceToNow(new Date(user.createdAt), {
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
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/users/${user.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {user.role === "superadmin" ? (
                      <DropdownMenuItem
                        className="text-destructive"
                        disabled={user.id === currentUserId}
                        onClick={() => {
                          setUserToRevoke(user)
                          setRevokeDialogOpen(true)
                        }}
                      >
                        <ShieldOff className="mr-2 h-4 w-4" />
                        Revocar superadmin
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        disabled={isGranting === user.id}
                        onClick={() => handleGrantSuperadmin(user)}
                      >
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        {isGranting === user.id ? "Otorgando..." : "Hacer superadmin"}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className={user.isActive ? "text-destructive" : ""}
                      disabled={user.id === currentUserId}
                      onClick={() => {
                        setUserToToggle(user)
                        setToggleDialogOpen(true)
                      }}
                    >
                      {user.isActive ? (
                        <>
                          <UserX className="mr-2 h-4 w-4" />
                          Desactivar usuario
                        </>
                      ) : (
                        <>
                          <UserCheck className="mr-2 h-4 w-4" />
                          Activar usuario
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      disabled={user.id === currentUserId}
                      onClick={() => {
                        setUserToDelete(user)
                        setDeleteDialogOpen(true)
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar usuario
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <RevokeAccessDialog
        open={revokeDialogOpen}
        onOpenChange={setRevokeDialogOpen}
        user={userToRevoke}
        onSuccess={() => {
          setRevokeDialogOpen(false)
          setUserToRevoke(null)
        }}
      />

      <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {userToToggle?.isActive ? "Desactivar usuario" : "Activar usuario"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {userToToggle?.isActive
                ? `Esta acción desactivará al usuario "${userToToggle?.name || userToToggle?.email}". No podrá iniciar sesión ni acceder a la plataforma.`
                : `Esta acción activará al usuario "${userToToggle?.name || userToToggle?.email}". Podrá iniciar sesión y acceder a la plataforma.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isToggling}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleStatus}
              disabled={isToggling}
              className={userToToggle?.isActive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {isToggling
                ? "Procesando..."
                : userToToggle?.isActive
                  ? "Desactivar"
                  : "Activar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar usuario</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente al usuario &quot;{userToDelete?.name || userToDelete?.email}&quot;
              y todos sus datos asociados. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
