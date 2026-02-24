"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Mail } from "lucide-react"
import { toast } from "sonner"
import { inviteSuperadminAction, updateUserAction } from "@/app/admin/users/actions"

const inviteSchema = z.object({
  email: z.string().email("Email inválido"),
  name: z.string().min(1, "Nombre requerido"),
})

const editSchema = z.object({
  email: z.string().email("Email inválido"),
  name: z.string().optional(),
})

type InviteInput = z.infer<typeof inviteSchema>
type EditInput = z.infer<typeof editSchema>

interface UserFormProps {
  mode: "create" | "edit"
  user?: {
    id: string
    email: string
    name: string | null
  }
}

export function UserForm({ mode, user }: UserFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const inviteForm = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      email: "",
      name: "",
    },
  })

  const editForm = useForm<EditInput>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      email: user?.email || "",
      name: user?.name || "",
    },
  })

  const onInviteSubmit = async (data: InviteInput) => {
    setIsSubmitting(true)

    const formData = new FormData()
    formData.append("email", data.email)
    formData.append("name", data.name)

    const result = await inviteSuperadminAction(formData)

    setIsSubmitting(false)

    if (result?.success) {
      toast.success("Invitación enviada correctamente")
      router.push("/admin/users")
    } else {
      toast.error(result?.error || "Error al enviar invitación")
    }
  }

  const onEditSubmit = async (data: EditInput) => {
    if (!user) return

    setIsSubmitting(true)

    const formData = new FormData()
    formData.append("email", data.email)
    if (data.name) formData.append("name", data.name)

    const result = await updateUserAction(user.id, formData)

    setIsSubmitting(false)

    if (result?.success) {
      toast.success("Usuario actualizado correctamente")
      router.push("/admin/users")
    } else {
      toast.error(result?.error || "Error al guardar usuario")
    }
  }

  if (mode === "create") {
    return (
      <form onSubmit={inviteForm.handleSubmit(onInviteSubmit)} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input
            id="name"
            placeholder="Nombre del usuario"
            {...inviteForm.register("name")}
          />
          {inviteForm.formState.errors.name && (
            <p className="text-sm text-destructive">
              {inviteForm.formState.errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="usuario@ejemplo.com"
            {...inviteForm.register("email")}
          />
          {inviteForm.formState.errors.email && (
            <p className="text-sm text-destructive">
              {inviteForm.formState.errors.email.message}
            </p>
          )}
        </div>

        <div className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
          <p>
            Se enviará un email de invitación a esta dirección. El usuario
            deberá aceptar la invitación para obtener acceso como{" "}
            <strong>superadmin</strong> al panel de administración.
          </p>
          <p className="mt-2">La invitación expirará en 7 días.</p>
        </div>

        <div className="flex gap-4 pt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Mail className="mr-2 h-4 w-4" />
            )}
            Enviar invitación
          </Button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="usuario@ejemplo.com"
          {...editForm.register("email")}
        />
        {editForm.formState.errors.email && (
          <p className="text-sm text-destructive">
            {editForm.formState.errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">
          Nombre
          <span className="ml-2 font-normal text-muted-foreground">
            (opcional)
          </span>
        </Label>
        <Input
          id="name"
          placeholder="Nombre del usuario"
          {...editForm.register("name")}
        />
        {editForm.formState.errors.name && (
          <p className="text-sm text-destructive">
            {editForm.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="flex gap-4 pt-4">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Guardar cambios
        </Button>
      </div>
    </form>
  )
}
