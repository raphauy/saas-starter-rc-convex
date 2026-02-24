'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { maxCampaignContactsSchema } from '@/lib/validations/system-config'

const formSchema = z.object({
  value: maxCampaignContactsSchema,
})

type FormData = z.infer<typeof formSchema>

export function MaxCampaignContactsForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const configData = useQuery(api.systemConfig.get, { key: 'maxCampaignContacts' })
  const setConfig = useMutation(api.systemConfig.set)

  const currentConfig = (configData as number | null) ?? 100

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      value: currentConfig,
    },
    values: {
      value: currentConfig,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const currentValue = watch('value')

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)
    try {
      await setConfig({ key: 'maxCampaignContacts', value: data.value })
      toast.success('Configuracion guardada')
      reset(data)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Error')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (configData === undefined) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="max-w-xs space-y-2">
        <Label htmlFor="value">Maximo de contactos</Label>
        <Input
          id="value"
          type="number"
          min={10}
          max={10000}
          {...register('value', { valueAsNumber: true })}
        />
        {errors.value && (
          <p className="text-sm text-destructive">{errors.value.message}</p>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        No se enviaran mas de{' '}
        <span className="font-medium">{currentValue.toLocaleString()}</span> mensajes por dia en campanas.
      </p>

      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
