'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  messageDelaySchema,
  type MessageDelayInput,
} from '@/lib/validations/system-config'

export function MessageDelayForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const configData = useQuery(api.systemConfig.get, { key: 'messageDelay' })
  const setConfig = useMutation(api.systemConfig.set)

  const config = configData as { minSeconds: number; maxSeconds: number } | null

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<MessageDelayInput>({
    resolver: zodResolver(messageDelaySchema),
    defaultValues: {
      minSeconds: config?.minSeconds ?? 60,
      maxSeconds: config?.maxSeconds ?? 120,
    },
    values: config ? {
      minSeconds: config.minSeconds,
      maxSeconds: config.maxSeconds,
    } : undefined,
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const minSeconds = watch('minSeconds')
  const maxSeconds = watch('maxSeconds')

  const onSubmit = async (data: MessageDelayInput) => {
    setIsSubmitting(true)
    try {
      await setConfig({ key: 'messageDelay', value: data })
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
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="minSeconds">Minimo (segundos)</Label>
          <Input
            id="minSeconds"
            type="number"
            min={10}
            max={300}
            {...register('minSeconds', { valueAsNumber: true })}
          />
          {errors.minSeconds && (
            <p className="text-sm text-destructive">{errors.minSeconds.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="maxSeconds">Maximo (segundos)</Label>
          <Input
            id="maxSeconds"
            type="number"
            min={10}
            max={600}
            {...register('maxSeconds', { valueAsNumber: true })}
          />
          {errors.maxSeconds && (
            <p className="text-sm text-destructive">{errors.maxSeconds.message}</p>
          )}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Cada mensaje se enviara con un delay aleatorio entre{' '}
        <span className="font-medium">{minSeconds}</span> y{' '}
        <span className="font-medium">{maxSeconds}</span> segundos respecto al anterior.
      </p>

      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
