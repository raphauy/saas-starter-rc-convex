"use client"

import Link from "next/link"
import { Smartphone, ExternalLink } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface Instance {
  id: string
  name: string
  instanceName: string
  phoneNumber: string | null
  profileName: string | null
  profilePictureUrl: string | null
  isActive: boolean
  client: {
    id: string
    name: string
    slug: string
  }
  evolutionServer: {
    id: string
    name: string
    url: string
    apiKey: string
  } | null
}

interface InstancesTableProps {
  instances: Instance[]
}

export function InstancesTable({ instances }: InstancesTableProps) {
  if (instances.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-md border border-dashed text-muted-foreground">
        No hay instancias configuradas
      </div>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Instancia</TableHead>
          <TableHead>Cliente</TableHead>
          <TableHead>Telefono</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="w-[70px]"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {instances.map((instance) => (
          <TableRow key={instance.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  {instance.profilePictureUrl ? (
                    <AvatarImage src={instance.profilePictureUrl} alt={instance.name} />
                  ) : null}
                  <AvatarFallback className="bg-primary/10">
                    <Smartphone className="h-4 w-4 text-primary" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium">{instance.name}</div>
                  <div className="text-xs text-muted-foreground">{instance.instanceName}</div>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <Link
                href={`/c/${instance.client.slug}`}
                className="text-primary hover:underline"
              >
                {instance.client.name}
              </Link>
            </TableCell>
            <TableCell>
              {instance.phoneNumber ? (
                <div>
                  <div>{instance.phoneNumber}</div>
                  {instance.profileName && (
                    <div className="text-xs text-muted-foreground">{instance.profileName}</div>
                  )}
                </div>
              ) : (
                <span className="text-muted-foreground">Sin conectar</span>
              )}
            </TableCell>
            <TableCell>
              <Badge variant={instance.isActive ? "default" : "secondary"}>
                {instance.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </TableCell>
            <TableCell>
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/c/${instance.client.slug}`}>
                  <ExternalLink className="h-4 w-4" />
                  <span className="sr-only">Ver detalles</span>
                </Link>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
