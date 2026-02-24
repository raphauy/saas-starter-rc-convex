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
import { Loader2, Mail, ShieldCheck, User } from "lucide-react"
import { cn } from "@/lib/utils"

const inviteClientUserSchema = z.object({
  email: z.string().email("Email invalido"),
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
  const createInvitation = useMutation(api.clientUserInvitations.create)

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
      await createInvitation({
        slug,
        email: data.email,
        name: data.name || undefined,
        role: data.role,
      })
      toast.success("Invitacion enviada correctamente")
      router.push(`/c/${slug}/users`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al enviar la invitacion")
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
                El usuario recibira un email con instrucciones para unirse a{" "}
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
                Si el usuario no tiene cuenta, se usara este nombre al crearla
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
                        Acceso completo, puede gestionar usuarios y configuracion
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
            {isLoading ? "Enviando..." : "Enviar invitacion"}
          </Button>
        </div>
      </form>
    </Form>
  )
}
