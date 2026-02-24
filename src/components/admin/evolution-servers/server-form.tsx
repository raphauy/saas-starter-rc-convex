"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Eye, EyeOff, Loader2, CheckCircle2, XCircle, Wifi } from "lucide-react"
import { toast } from "sonner"
import {
  createEvolutionServerSchema,
  type CreateEvolutionServerInput,
} from "@/lib/validations/evolution-server"
import {
  createServerAction,
  updateServerAction,
  testCredentialsAction,
} from "@/app/admin/evolution-servers/actions"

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
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
  } | null>(null)

  const {
    register,
    handleSubmit,
    watch,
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

    const formData = new FormData()
    formData.append("name", data.name)
    formData.append("url", data.url)
    formData.append("apiKey", data.apiKey)
    formData.append("allowedIps", data.allowedIps || "")

    let result

    if (mode === "create") {
      result = await createServerAction(formData)
    } else if (server) {
      result = await updateServerAction(server.id, formData)
    }

    setIsSubmitting(false)

    if (result?.success) {
      toast.success(
        mode === "create"
          ? "Servidor creado correctamente"
          : "Servidor actualizado correctamente"
      )
      router.push("/admin/evolution-servers")
    } else {
      toast.error(result?.error || "Error al guardar servidor")
    }
  }

  const urlValue = watch("url")
  const apiKeyValue = watch("apiKey")

  const handleTestConnection = async () => {
    if (!urlValue) {
      toast.error("Ingresa la URL del servidor")
      return
    }
    if (!apiKeyValue) {
      toast.error("Ingresa el API Key para probar la conexión")
      return
    }

    setIsTesting(true)
    setTestResult(null)

    try {
      const result = await testCredentialsAction(urlValue, apiKeyValue)

      if (result.success) {
        setTestResult({
          success: true,
          message: result.data?.version
            ? `Conectado - Evolution API v${result.data.version}`
            : "Conexión exitosa",
        })
      } else {
        setTestResult({
          success: false,
          message: result.error || "Error de conexión",
        })
      }
    } catch {
      setTestResult({
        success: false,
        message: "Error al probar conexión",
      })
    } finally {
      setIsTesting(false)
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
            placeholder={mode === "edit" ? "••••••••" : "Tu API Key"}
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

        <div className="flex items-center gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTestConnection}
            disabled={isTesting || isSubmitting}
          >
            {isTesting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Wifi className="mr-2 h-4 w-4" />
            )}
            Probar conexión
          </Button>

          {testResult && (
            <div
              className={`flex items-center gap-1.5 text-sm ${
                testResult.success ? "text-green-600" : "text-destructive"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>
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
