'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  messageDelaySchema,
  type MessageDelayInput,
} from '@/lib/validations/system-config'
import {
  getMessageDelayAction,
  updateMessageDelayAction,
} from '@/app/admin/settings/actions'

export function MessageDelayForm() {
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(true)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<MessageDelayInput>({
    resolver: zodResolver(messageDelaySchema),
    defaultValues: {
      minSeconds: 60,
      maxSeconds: 120,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const minSeconds = watch('minSeconds')
  const maxSeconds = watch('maxSeconds')

  useEffect(() => {
    async function loadConfig() {
      const result = await getMessageDelayAction()
      if (result.success && result.data) {
        reset(result.data)
      }
      setIsLoading(false)
    }
    loadConfig()
  }, [reset])

  const onSubmit = (data: MessageDelayInput) => {
    startTransition(async () => {
      const result = await updateMessageDelayAction(data)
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
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="minSeconds">Mínimo (segundos)</Label>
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
          <Label htmlFor="maxSeconds">Máximo (segundos)</Label>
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
        Cada mensaje se enviará con un delay aleatorio entre{' '}
        <span className="font-medium">{minSeconds}</span> y{' '}
        <span className="font-medium">{maxSeconds}</span> segundos respecto al anterior.
      </p>

      <Button type="submit" disabled={isPending || !isDirty}>
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
