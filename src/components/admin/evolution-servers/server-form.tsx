"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Eye, EyeOff, Loader2, Wifi } from "lucide-react"
import { toast } from "sonner"
import {
  createEvolutionServerSchema,
  type CreateEvolutionServerInput,
} from "@/lib/validations/evolution-server"

interface ServerFormProps {
  mode: "create" | "edit"
  server?: {
    id: string
    name: string
    url: string
    allowedIps?: string | null
  }
}

export function ServerForm({ mode, server }: ServerFormProps) {
  const router = useRouter()
  const [showApiKey, setShowApiKey] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const createServer = useMutation(api.evolutionServers.create)
  const updateServer = useMutation(api.evolutionServers.update)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateEvolutionServerInput>({
    resolver: zodResolver(createEvolutionServerSchema),
    defaultValues: {
      name: server?.name || "",
      url: server?.url || "",
      apiKey: "",
      allowedIps: server?.allowedIps || "",
    },
  })

  const onSubmit = async (data: CreateEvolutionServerInput) => {
    setIsSubmitting(true)

    try {
      if (mode === "create") {
        await createServer({
          name: data.name,
          url: data.url,
          apiKey: data.apiKey,
          allowedIps: data.allowedIps || undefined,
        })
        toast.success("Servidor creado correctamente")
      } else if (server) {
        await updateServer({
          serverId: server.id as Id<"evolutionServers">,
          name: data.name,
          url: data.url,
          ...(data.apiKey ? { apiKey: data.apiKey } : {}),
          allowedIps: data.allowedIps || null,
        })
        toast.success("Servidor actualizado correctamente")
      }
      router.push("/admin/evolution-servers")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al guardar servidor")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Nombre</Label>
        <Input
          id="name"
          placeholder="Mi servidor Evolution"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="url">URL del servidor</Label>
        <Input
          id="url"
          placeholder="https://evolution.midominio.com"
          {...register("url")}
        />
        {errors.url && (
          <p className="text-sm text-destructive">{errors.url.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="apiKey">
          API Key
          {mode === "edit" && (
            <span className="text-muted-foreground font-normal ml-2">
              (dejar vacio para mantener el actual)
            </span>
          )}
        </Label>
        <div className="relative">
          <Input
            id="apiKey"
            type={showApiKey ? "text" : "password"}
            placeholder={mode === "edit" ? "????????????????" : "Tu API Key"}
            {...register("apiKey", {
              required: mode === "create" ? "El API Key es requerido" : false,
            })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowApiKey(!showApiKey)}
          >
            {showApiKey ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
        </div>
        {errors.apiKey && (
          <p className="text-sm text-destructive">{errors.apiKey.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="allowedIps">
          IPs permitidas
          <span className="text-muted-foreground font-normal ml-2">
            (opcional)
          </span>
        </Label>
        <Textarea
          id="allowedIps"
          placeholder="45.123.45.67, 45.123.45.68"
          rows={2}
          {...register("allowedIps")}
        />
        <p className="text-xs text-muted-foreground">
          Separar multiples IPs con comas. Dejar vacio para aceptar webhooks desde cualquier IP.
        </p>
        {errors.allowedIps && (
          <p className="text-sm text-destructive">{errors.allowedIps.message}</p>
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
          {mode === "create" ? "Crear servidor" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}
