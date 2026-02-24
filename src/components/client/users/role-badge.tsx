import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Role = "superadmin" | "admin" | "operator" | string

interface RoleBadgeProps {
  role: Role
  className?: string
}

const roleLabels: Record<string, string> = {
  superadmin: "Superadmin",
  admin: "Administrador",
  operator: "Operador",
}

const roleVariants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  superadmin: "default",
  admin: "default",
  operator: "secondary",
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return (
    <Badge
      variant={roleVariants[role] ?? "outline"}
      className={cn(className)}
    >
      {roleLabels[role] ?? role}
    </Badge>
  )
}
