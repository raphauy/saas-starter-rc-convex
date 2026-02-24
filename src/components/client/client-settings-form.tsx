"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { updateClientSettingsAction } from "@/app/c/[slug]/settings/actions"

const clientSettingsSchema = z.object({
  name: z.string().min(1, "El nombre es requerido").max(100, "Máximo 100 caracteres"),
  description: z.string().max(500, "Máximo 500 caracteres").optional(),
})

type ClientSettingsInput = z.infer<typeof clientSettingsSchema>

interface ClientSettingsFormProps {
  client: {
    id: string
    name: string
    slug: string
    description: string | null
    image: string | null
  }
}

export function ClientSettingsForm({ client }: ClientSettingsFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ClientSettingsInput>({
    resolver: zodResolver(clientSettingsSchema),
    defaultValues: {
      name: client.name,
      description: client.description || "",
    },
  })

  const onSubmit = async (data: ClientSettingsInput) => {
    setIsSubmitting(true)

    const formData = new FormData()
    formData.append("name", data.name)
    if (data.description) formData.append("description", data.description)

    const result = await updateClientSettingsAction(client.id, client.slug, formData)

    setIsSubmitting(false)

    if (result.success) {
      toast.success("Configuración actualizada correctamente")
    } else {
      toast.error(result.error || "Error al guardar configuración")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Información del cliente</CardTitle>
          <CardDescription>
            Configura la información básica de tu organización
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              placeholder="Mi empresa"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">
              Slug
              <span className="text-muted-foreground font-normal ml-2">
                (URL del dashboard)
              </span>
            </Label>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">/c/</span>
              <Input
                id="slug"
                value={client.slug}
                disabled
                className="font-mono bg-muted"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Solo el superadmin puede modificar el slug
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">
              Descripción
              <span className="text-muted-foreground font-normal ml-2">
                (opcional)
              </span>
            </Label>
            <Textarea
              id="description"
              placeholder="Descripción del cliente..."
              rows={3}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-sm text-destructive">{errors.description.message}</p>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar cambios
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
