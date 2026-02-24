'use client'

import { useParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Loader2 } from "lucide-react"
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { UserForm } from "@/components/admin/users/user-form"

export default function EditUserPage() {
  const params = useParams()
  const id = params.id as Id<"users">

  const user = useQuery(api.users.getById, { userId: id })

  if (user === undefined) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  if (user === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Usuario no encontrado</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
          <Link href="/admin/users">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a usuarios
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Editar Usuario</h1>
          <p className="text-muted-foreground">
            Modifica los datos de {user.name || user.email}
          </p>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informacion del usuario</CardTitle>
          <CardDescription>
            Actualiza los datos basicos del usuario
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserForm
            mode="edit"
            user={{
              id: user._id,
              email: user.email ?? '',
              name: user.name ?? null,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
