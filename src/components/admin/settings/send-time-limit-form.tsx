'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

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
import {
  getSendTimeLimitAction,
  updateSendTimeLimitAction,
} from '@/app/admin/settings/actions'

const TIMEZONE = 'America/Montevideo'

const hours = Array.from({ length: 24 }, (_, i) => i)
const minutes = [0, 15, 30, 45]

export function SendTimeLimitForm() {
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(true)

  const {
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<SendTimeLimitInput>({
    resolver: zodResolver(sendTimeLimitSchema),
    defaultValues: {
      enabled: false,
      startHour: 8,
      startMinute: 0,
      endHour: 19,
      endMinute: 0,
    },
  })

  // eslint-disable-next-line react-hooks/incompatible-library
  const enabled = watch('enabled')
  const startHour = watch('startHour')
  const startMinute = watch('startMinute')
  const endHour = watch('endHour')
  const endMinute = watch('endMinute')

  useEffect(() => {
    async function loadConfig() {
      const result = await getSendTimeLimitAction()
      if (result.success && result.data) {
        setValue('enabled', result.data.enabled)
        setValue('startHour', result.data.startHour)
        setValue('startMinute', result.data.startMinute)
        setValue('endHour', result.data.endHour)
        setValue('endMinute', result.data.endMinute)
      }
      setIsLoading(false)
    }
    loadConfig()
  }, [setValue])

  const onSubmit = (data: SendTimeLimitInput) => {
    startTransition(async () => {
      const result = await updateSendTimeLimitAction(data)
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
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="enabled">Habilitar límite de horario</Label>
          <p className="text-sm text-muted-foreground">
            Los mensajes automáticos fuera de horario serán descartados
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

      <Button type="submit" disabled={isPending || !isDirty}>
        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Guardar cambios
      </Button>
    </form>
  )
}
