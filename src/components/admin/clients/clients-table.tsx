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
import { MoreHorizontal, Pencil, Power, Eye, ExternalLink } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { toast } from "sonner"

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

interface Client {
  id: string
  name: string
  slug: string
  description: string | null
  image: string | null
  isActive: boolean
  createdAt: Date
  evolutionServer: {
    id: string
    name: string
    isActive: boolean
  } | null
  _count: {
    users: number
  }
}

interface ClientsTableProps {
  clients: Client[]
}

export function ClientsTable({ clients }: ClientsTableProps) {
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false)
  const [clientToToggle, setClientToToggle] = useState<Client | null>(null)
  const [isToggling, setIsToggling] = useState(false)

  const updateClient = useMutation(api.clients.update)

  const handleToggleStatus = async () => {
    if (!clientToToggle) return

    setIsToggling(true)
    try {
      await updateClient({
        clientId: clientToToggle.id as Id<"clients">,
        isActive: !clientToToggle.isActive,
      })
      toast.success(
        clientToToggle.isActive
          ? "Cliente desactivado correctamente"
          : "Cliente activado correctamente"
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al cambiar estado")
    }

    setIsToggling(false)
    setToggleDialogOpen(false)
    setClientToToggle(null)
  }

  if (clients.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay clientes registrados
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>Servidor Evolution</TableHead>
            <TableHead>Usuarios</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="w-[70px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client) => (
            <TableRow key={client.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={client.image ?? undefined} alt={client.name} />
                    <AvatarFallback className="text-xs">
                      {getInitials(client.name)}
                    </AvatarFallback>
                  </Avatar>
                  <Link
                    href={`/c/${client.slug}`}
                    className="font-medium hover:underline"
                  >
                    {client.name}
                  </Link>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground font-mono text-sm">
                {client.slug}
              </TableCell>
              <TableCell>
                {client.evolutionServer ? (
                  <div className="flex items-center gap-2">
                    <span>{client.evolutionServer.name}</span>
                    {!client.evolutionServer.isActive && (
                      <Badge variant="destructive" className="text-xs">
                        Inactivo
                      </Badge>
                    )}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Sin asignar</span>
                )}
              </TableCell>
              <TableCell>{client._count.users}</TableCell>
              <TableCell>
                <Badge variant={client.isActive ? "default" : "secondary"}>
                  {client.isActive ? "Activo" : "Inactivo"}
                </Badge>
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
                      <Link href={`/admin/clients/${client.id}`}>
                        <Eye className="mr-2 h-4 w-4" />
                        Ver detalles
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/admin/clients/${client.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/c/${client.slug}`} target="_blank">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Ir al dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className={client.isActive ? "text-destructive" : ""}
                      onClick={() => {
                        setClientToToggle(client)
                        setToggleDialogOpen(true)
                      }}
                    >
                      <Power className="mr-2 h-4 w-4" />
                      {client.isActive ? "Desactivar" : "Activar"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={toggleDialogOpen} onOpenChange={setToggleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {clientToToggle?.isActive ? "Desactivar cliente?" : "Activar cliente?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {clientToToggle?.isActive
                ? `Esta accion desactivara el cliente "${clientToToggle?.name}". Los usuarios no podran acceder al dashboard.`
                : `Esta accion activara el cliente "${clientToToggle?.name}". Los usuarios podran acceder al dashboard.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isToggling}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleToggleStatus}
              disabled={isToggling}
              className={clientToToggle?.isActive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {isToggling
                ? "Procesando..."
                : clientToToggle?.isActive
                  ? "Desactivar"
                  : "Activar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
