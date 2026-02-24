"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
import { Loader2, Mail, ShieldCheck, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { inviteClientUserAction } from "@/app/c/[slug]/users/actions"

const inviteClientUserSchema = z.object({
  email: z.string().email("Email inválido"),
  name: z.string().optional(),
  role: z.enum(["admin", "operator"]),
})

type InviteClientUserData = z.infer<typeof inviteClientUserSchema>

interface ClientUserInviteFormProps {
  slug: string
  clientName: string
}

export function ClientUserInviteForm({ slug, clientName }: ClientUserInviteFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<InviteClientUserData>({
    resolver: zodResolver(inviteClientUserSchema),
    defaultValues: {
      email: "",
      name: "",
      role: "operator",
    },
  })

  const onSubmit = async (data: InviteClientUserData) => {
    setIsLoading(true)

    try {
      const formData = new FormData()
      formData.append("email", data.email)
      if (data.name) formData.append("name", data.name)
      formData.append("role", data.role)

      const result = await inviteClientUserAction(slug, formData)

      if (result.success) {
        toast.success("Invitación enviada correctamente")
        router.push(`/c/${slug}/users`)
        router.refresh()
      } else {
        toast.error(result.error || "Error al enviar la invitación")
      }
    } catch {
      toast.error("Error al enviar la invitación")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="usuario@ejemplo.com"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormDescription>
                El usuario recibirá un email con instrucciones para unirse a{" "}
                {clientName}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre (opcional)</FormLabel>
              <FormControl>
                <Input
                  placeholder="Nombre del usuario"
                  {...field}
                  disabled={isLoading}
                />
              </FormControl>
              <FormDescription>
                Si el usuario no tiene cuenta, se usará este nombre al crearla
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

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
                  disabled={isLoading}
                >
                  <Label
                    htmlFor="operator"
                    className={cn(
                      "flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-colors hover:bg-accent",
                      field.value === "operator"
                        ? "border-primary bg-primary/5"
                        : "border-muted"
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
                      "flex cursor-pointer items-center gap-4 rounded-lg border-2 p-4 transition-colors hover:bg-accent",
                      field.value === "admin"
                        ? "border-primary bg-primary/5"
                        : "border-muted"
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
                        Acceso completo, puede gestionar usuarios y configuración
                      </div>
                    </div>
                  </Label>
                </RadioGroup>
              </FormControl>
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
          <Button type="submit" className="flex-1" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Mail className="mr-2 h-4 w-4" />
            )}
            {isLoading ? "Enviando..." : "Enviar invitación"}
          </Button>
        </div>
      </form>
    </Form>
  )
}
