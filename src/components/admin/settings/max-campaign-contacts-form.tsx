'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { maxCampaignContactsSchema } from '@/lib/validations/system-config'
import {
  getMaxCampaignContactsAction,
  updateMaxCampaignContactsAction,
} from '@/app/admin/settings/actions'

const formSchema = z.object({
  value: maxCampaignContactsSchema,
})

type FormData = z.infer<typeof formSchema>

export function MaxCampaignContactsForm() {
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(true)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      value: 100,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const currentValue = watch('value')

  useEffect(() => {
    async function loadConfig() {
      const result = await getMaxCampaignContactsAction()
      if (result.success && result.data !== undefined) {
        reset({ value: result.data })
      }
      setIsLoading(false)
    }
    loadConfig()
  }, [reset])

  const onSubmit = (data: FormData) => {
    startTransition(async () => {
      const result = await updateMaxCampaignContactsAction(data.value)
      if (result.success) {
        toast.success('Configuración guardada')
        reset(data)
      } else {
        toast.error(result.error)
      }
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="max-w-xs space-y-2">
        <Label htmlFor="value">Máximo de contactos</Label>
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
        No se enviarán más de{' '}
        <span className="font-medium">{currentValue.toLocaleString()}</span> mensajes por día en campañas.
      </p>

      <Button type="submit" disabled={isPending || !isDirty}>
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
