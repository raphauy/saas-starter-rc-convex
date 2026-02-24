"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Loader2, Save, ShieldCheck, User } from "lucide-react"
import { cn } from "@/lib/utils"

const updateClientUserRoleSchema = z.object({
  role: z.enum(["admin", "operator"]),
})

type UpdateClientUserRoleData = z.infer<typeof updateClientUserRoleSchema>

interface ClientUserEditFormProps {
  slug: string
  clientUserId: string
  currentRole: "admin" | "operator"
  user: {
    id: string
    email: string
    name: string | null
  }
  isLastAdmin: boolean
  isSelf: boolean
}

export function ClientUserEditForm({
  slug,
  clientUserId,
  currentRole,
  user,
  isLastAdmin,
  isSelf,
}: ClientUserEditFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const updateRole = useMutation(api.clientUsers.updateRole)

  const form = useForm<UpdateClientUserRoleData>({
    resolver: zodResolver(updateClientUserRoleSchema),
    defaultValues: {
      role: currentRole,
    },
  })

  const onSubmit = async (data: UpdateClientUserRoleData) => {
    if (isSelf && data.role !== "admin") {
      toast.error("No puedes cambiar tu propio rol de administrador")
      return
    }

    if (currentRole === "admin" && data.role === "operator" && isLastAdmin) {
      toast.error("No puedes quitar el rol de admin al ultimo administrador")
      return
    }

    if (data.role === currentRole) {
      toast.info("No hay cambios para guardar")
      return
    }

    setIsLoading(true)

    try {
      await updateRole({
        clientUserId: clientUserId as any,
        slug,
        newRole: data.role,
      })
      toast.success("Rol actualizado correctamente")
      router.push(`/c/${slug}/users`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al actualizar el rol")
    } finally {
      setIsLoading(false)
    }
  }

  const canChangeRole = !isSelf && !(currentRole === "admin" && isLastAdmin)

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Email</label>
            <Input value={user.email} disabled className="mt-1" />
            <p className="mt-1 text-sm text-muted-foreground">
              El email no puede ser modificado
            </p>
          </div>

          <div>
            <label className="text-sm font-medium">Nombre</label>
            <Input value={user.name || "-"} disabled className="mt-1" />
            <p className="mt-1 text-sm text-muted-foreground">
              El nombre se gestiona desde el perfil del usuario
            </p>
          </div>
        </div>

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rol del usuario</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="grid gap-3 pt-2"
                  disabled={isLoading || !canChangeRole}
                >
                  <Label
                    htmlFor="operator"
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-colors",
                      canChangeRole && "hover:bg-accent",
                      field.value === "operator"
                        ? "border-primary bg-primary/5"
                        : "border-muted",
                      !canChangeRole && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    <RadioGroupItem
                      value="operator"
                      id="operator"
                      className="sr-only"
                    />
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                      <User className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold">Operador</div>
                      <div className="text-sm text-muted-foreground">
                        Puede gestionar contactos y conversaciones
                      </div>
                    </div>
                  </Label>

                  <Label
                    htmlFor="admin"
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-colors",
                      canChangeRole && "hover:bg-accent",
                      field.value === "admin"
                        ? "border-primary bg-primary/5"
                        : "border-muted",
                      !canChangeRole && "opacity-60 cursor-not-allowed"
                    )}
                  >
                    <RadioGroupItem
                      value="admin"
                      id="admin"
                      className="sr-only"
                    />
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                      <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold">Administrador</div>
                      <div className="text-sm text-muted-foreground">
                        Acceso completo, puede gestionar usuarios y configuracion
                      </div>
                    </div>
                  </Label>
                </RadioGroup>
              </FormControl>
              {isSelf && (
                <FormDescription className="text-amber-600">
                  No puedes cambiar tu propio rol
                </FormDescription>
              )}
              {isLastAdmin && currentRole === "admin" && !isSelf && (
                <FormDescription className="text-amber-600">
                  Este es el ultimo administrador, no puede ser degradado a operador
                </FormDescription>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-4 pt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => router.back()}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button type="submit" className="flex-1" disabled={isLoading || !canChangeRole}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Guardando..." : "Guardar cambios"}
          </Button>
        </div>
      </form>
    </Form>
  )
}
