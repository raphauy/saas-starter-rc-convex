"use client"

import { useState, useEffect } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  createClientSchema,
  type CreateClientInput,
} from "@/lib/validations/client"
import { ImageUpload } from "@/components/shared/image-upload"
import { generateSlug } from "@/lib/utils"

interface EvolutionServer {
  id: string
  name: string
  isActive: boolean
}

interface ClientFormProps {
  mode: "create" | "edit"
  client?: {
    id: string
    name: string
    slug: string
    description: string | null
    image: string | null
    evolutionServerId: string | null
  }
  evolutionServers: EvolutionServer[]
}

export function ClientForm({ mode, client, evolutionServers }: ClientFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedServerId, setSelectedServerId] = useState<string | undefined>(
    client?.evolutionServerId || undefined
  )
  const [imageUrl, setImageUrl] = useState<string | null>(client?.image || null)

  const createClient = useMutation(api.clients.create)
  const updateClient = useMutation(api.clients.update)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateClientInput>({
    resolver: zodResolver(createClientSchema),
    defaultValues: {
      name: client?.name || "",
      slug: client?.slug || "",
      description: client?.description || "",
      evolutionServerId: client?.evolutionServerId || undefined,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const nameValue = watch("name")

  useEffect(() => {
    if (mode === "create" && nameValue) {
      setValue("slug", generateSlug(nameValue))
    }
  }, [nameValue, mode, setValue])

  const handleImageChange = (url: string | null) => {
    setImageUrl(url)
  }

  const handleImageError = (error: string) => {
    toast.error(error)
  }

  const onSubmit = async (data: CreateClientInput) => {
    setIsSubmitting(true)

    try {
      if (mode === "create") {
        await createClient({
          name: data.name,
          slug: data.slug,
          description: data.description || undefined,
          image: imageUrl || undefined,
          evolutionServerId: selectedServerId
            ? (selectedServerId as Id<"evolutionServers">)
            : undefined,
        })
        toast.success("Cliente creado correctamente")
      } else if (client) {
        await updateClient({
          clientId: client.id as Id<"clients">,
          name: data.name,
          slug: data.slug,
          description: data.description || undefined,
          image: imageUrl ?? null,
          evolutionServerId: selectedServerId
            ? (selectedServerId as Id<"evolutionServers">)
            : null,
        })
        toast.success("Cliente actualizado correctamente")
      }
      router.push("/admin/clients")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al guardar cliente")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col items-center gap-2">
        <Label>Logo del cliente</Label>
        <ImageUpload
          value={imageUrl ?? undefined}
          onChange={handleImageChange}
          onError={handleImageError}
          aspectRatio="square"
          className="h-24 w-24 rounded-full overflow-hidden"
          disabled={isSubmitting}
        />
        <p className="text-xs text-muted-foreground">
          Imagen opcional para identificar al cliente
        </p>
      </div>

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
            placeholder="mi-empresa"
            className="font-mono"
            {...register("slug")}
          />
        </div>
        {errors.slug && (
          <p className="text-sm text-destructive">{errors.slug.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">
          Descripcion
          <span className="text-muted-foreground font-normal ml-2">
            (opcional)
          </span>
        </Label>
        <Textarea
          id="description"
          placeholder="Descripcion del cliente..."
          rows={3}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="evolutionServer">
          Servidor Evolution
          <span className="text-muted-foreground font-normal ml-2">
            (opcional)
          </span>
        </Label>
        <Select
          value={selectedServerId}
          onValueChange={(value) => {
            setSelectedServerId(value === "none" ? undefined : value)
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar servidor..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sin asignar</SelectItem>
            {evolutionServers.map((server) => (
              <SelectItem
                key={server.id}
                value={server.id}
                disabled={!server.isActive}
              >
                {server.name}
                {!server.isActive && " (Inactivo)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
          {mode === "create" ? "Crear cliente" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}
