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
import { MoreHorizontal, Pencil, Trash2, Power, Eye } from "lucide-react"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { toast } from "sonner"

interface Server {
  id: string
  name: string
  url: string
  isActive: boolean
  createdAt: Date
  _count?: {
    clients: number
  }
}

interface ServersTableProps {
  servers: Server[]
}

export function ServersTable({ servers }: ServersTableProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [serverToDelete, setServerToDelete] = useState<Server | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const removeServer = useMutation(api.evolutionServers.remove)
  const updateServer = useMutation(api.evolutionServers.update)

  const handleDelete = async () => {
    if (!serverToDelete) return

    setIsDeleting(true)
    try {
      await removeServer({ serverId: serverToDelete.id as Id<"evolutionServers"> })
      toast.success("Servidor eliminado correctamente")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al eliminar servidor")
    }

    setIsDeleting(false)
    setDeleteDialogOpen(false)
    setServerToDelete(null)
  }

  const handleToggleStatus = async (server: Server) => {
    try {
      await updateServer({
        serverId: server.id as Id<"evolutionServers">,
        isActive: !server.isActive,
      })
      toast.success(
        server.isActive
          ? "Servidor desactivado correctamente"
          : "Servidor activado correctamente"
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al cambiar estado")
    }
  }

  if (servers.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay servidores configurados
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Clientes</TableHead>
            <TableHead className="w-[70px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {servers.map((server) => (
            <TableRow key={server.id}>
              <TableCell className="font-medium">{server.name}</TableCell>
              <TableCell className="text-muted-foreground max-w-[200px] truncate">
                {server.url}
              </TableCell>
              <TableCell>
                <Badge variant={server.isActive ? "default" : "secondary"}>
                  {server.isActive ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell>{server._count?.clients ?? 0}</TableCell>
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
                      <Link href={`/admin/evolution-servers/${server.id}`}>
                        <Eye className="mr-2 h-4 w-4" />
                        Ver detalles
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/evolution-servers/${server.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleToggleStatus(server)}>
                      <Power className="mr-2 h-4 w-4" />
                      {server.isActive ? "Desactivar" : "Activar"}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive"
                      onClick={() => {
                        setServerToDelete(server)
                        setDeleteDialogOpen(true)
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar servidor?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion desactivara el servidor &quot;{serverToDelete?.name}&quot;.
              Los clientes asociados perderan la conexion con Evolution API.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
