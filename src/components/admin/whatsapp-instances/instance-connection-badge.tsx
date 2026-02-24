"use client"

import { useState, useEffect } from "react"
import { CheckCircle2, XCircle, Loader2 } from "lucide-react"
import { getInstanceStatusAction } from "@/app/admin/whatsapp-instances/actions"

interface InstanceConnectionBadgeProps {
  instanceId: string
}

export function InstanceConnectionBadge({ instanceId }: InstanceConnectionBadgeProps) {
  const [status, setStatus] = useState<"loading" | "connected" | "disconnected">("loading")

  useEffect(() => {
    async function checkStatus() {
      try {
        const result = await getInstanceStatusAction(instanceId)
        if (result.success && result.data) {
          setStatus(result.data.state === "open" ? "connected" : "disconnected")
        } else {
          setStatus("disconnected")
        }
      } catch {
        setStatus("disconnected")
      }
    }

    checkStatus()
  }, [instanceId])

  if (status === "loading") {
    return (
      <span className="flex items-center gap-1 text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Verificando...</span>
      </span>
    )
  }

  if (status === "connected") {
    return (
      <span className="flex items-center gap-1">
        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
        <span className="text-green-600">Conectado</span>
      </span>
    )
  }

  return (
    <span className="flex items-center gap-1">
      <XCircle className="h-3.5 w-3.5 text-red-500" />
      <span className="text-red-600">Desconectado</span>
    </span>
  )
}
