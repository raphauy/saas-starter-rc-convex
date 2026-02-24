import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

type ClientRole = "admin" | "operator"

interface ClientUser {
  id: string
  role: ClientRole
  createdAt: Date
  user: {
    id: string
    name: string | null
    email: string
    image: string | null
  }
}

interface ClientUsersListProps {
  users: ClientUser[]
}

function getInitials(name: string | null, email: string): string {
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

function getRoleBadgeVariant(role: ClientRole) {
  switch (role) {
    case "admin":
      return "default" as const
    case "operator":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

function getRoleLabel(role: ClientRole) {
  switch (role) {
    case "admin":
      return "Administrador"
    case "operator":
      return "Operador"
    default:
      return role
  }
}

export function ClientUsersList({ users }: ClientUsersListProps) {
  if (users.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay usuarios asignados a este cliente
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Usuario</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Rol</TableHead>
          <TableHead>Fecha de asignacion</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((clientUser) => (
          <TableRow key={clientUser.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={clientUser.user.image || undefined} />
                  <AvatarFallback className="text-xs">
                    {getInitials(clientUser.user.name, clientUser.user.email)}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium">
                  {clientUser.user.name || "Sin nombre"}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {clientUser.user.email}
            </TableCell>
            <TableCell>
              <Badge variant={getRoleBadgeVariant(clientUser.role)}>
                {getRoleLabel(clientUser.role)}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {clientUser.createdAt.toLocaleDateString("es-ES", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
