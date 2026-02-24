'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  sendTimeLimitSchema,
  type SendTimeLimitInput,
} from '@/lib/validations/system-config'

const TIMEZONE = 'America/Montevideo'

const hours = Array.from({ length: 24 }, (_, i) => i)
const minutes = [0, 15, 30, 45]

export function SendTimeLimitForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const configData = useQuery(api.systemConfig.get, { key: 'sendTimeLimit' })
  const setConfig = useMutation(api.systemConfig.set)

  const config = configData as { enabled: boolean; startHour: number; startMinute: number; endHour: number; endMinute: number } | null

  const {
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<SendTimeLimitInput>({
    resolver: zodResolver(sendTimeLimitSchema),
    defaultValues: {
      enabled: config?.enabled ?? false,
      startHour: config?.startHour ?? 8,
      startMinute: config?.startMinute ?? 0,
      endHour: config?.endHour ?? 19,
      endMinute: config?.endMinute ?? 0,
    },
    values: config ? {
      enabled: config.enabled,
      startHour: config.startHour,
      startMinute: config.startMinute,
      endHour: config.endHour,
      endMinute: config.endMinute,
    } : undefined,
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const enabled = watch('enabled')
  const startHour = watch('startHour')
  const startMinute = watch('startMinute')
  const endHour = watch('endHour')
  const endMinute = watch('endMinute')

  const onSubmit = async (data: SendTimeLimitInput) => {
    setIsSubmitting(true)
    try {
      await setConfig({ key: 'sendTimeLimit', value: data })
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
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="enabled">Habilitar limite de horario</Label>
          <p className="text-sm text-muted-foreground">
            Los mensajes automaticos fuera de horario seran descartados
          </p>
        </div>
        <Switch
          id="enabled"
          checked={enabled}
          onCheckedChange={(checked) => setValue('enabled', checked, { shouldDirty: true })}
        />
      </div>

      <div className={`space-y-6 ${!enabled ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="space-y-2">
          <Label>Hora de inicio</Label>
          <div className="flex items-center gap-2">
            <Select
              value={startHour.toString()}
              onValueChange={(v) => setValue('startHour', parseInt(v, 10), { shouldDirty: true })}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {hours.map((h) => (
                  <SelectItem key={h} value={h.toString()}>
                    {h.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-lg font-medium">:</span>
            <Select
              value={startMinute.toString()}
              onValueChange={(v) => setValue('startMinute', parseInt(v, 10), { shouldDirty: true })}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {minutes.map((m) => (
                  <SelectItem key={m} value={m.toString()}>
                    {m.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Hora de fin</Label>
          <div className="flex items-center gap-2">
            <Select
              value={endHour.toString()}
              onValueChange={(v) => setValue('endHour', parseInt(v, 10), { shouldDirty: true })}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {hours.map((h) => (
                  <SelectItem key={h} value={h.toString()}>
                    {h.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-lg font-medium">:</span>
            <Select
              value={endMinute.toString()}
              onValueChange={(v) => setValue('endMinute', parseInt(v, 10), { shouldDirty: true })}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {minutes.map((m) => (
                  <SelectItem key={m} value={m.toString()}>
                    {m.toString().padStart(2, '0')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Zona horaria: <span className="font-medium">{TIMEZONE}</span>
        </p>
      </div>

      <Button type="submit" disabled={isSubmitting || !isDirty}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
