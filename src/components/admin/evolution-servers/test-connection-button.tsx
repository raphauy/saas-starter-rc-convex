"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, CheckCircle2, XCircle, Wifi } from "lucide-react"
import { testConnectionAction } from "@/app/admin/evolution-servers/actions"
import { toast } from "sonner"

interface TestConnectionButtonProps {
  serverId: string
}

export function TestConnectionButton({ serverId }: TestConnectionButtonProps) {
  const [status, setStatus] = useState<"idle" | "testing" | "success" | "error">("idle")
  const [version, setVersion] = useState<string | null>(null)

  const handleTest = async () => {
    setStatus("testing")
    setVersion(null)

    const result = await testConnectionAction(serverId)

    if (result.success) {
      setStatus("success")
      setVersion(result.data?.version || null)
      toast.success(
        result.data?.version
          ? `Conexión exitosa - Evolution API v${result.data.version}`
          : "Conexión exitosa"
      )
    } else {
      setStatus("error")
      toast.error(result.error || "Error de conexión")
    }

    setTimeout(() => {
      setStatus("idle")
    }, 5000)
  }

  const getButtonContent = () => {
    switch (status) {
      case "testing":
        return (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Probando...
          </>
        )
      case "success":
        return (
          <>
            <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
            {version ? `v${version}` : "Conectado"}
          </>
        )
      case "error":
        return (
          <>
            <XCircle className="mr-2 h-4 w-4 text-red-500" />
            Error
          </>
        )
      default:
        return (
          <>
            <Wifi className="mr-2 h-4 w-4" />
            Probar conexión
          </>
        )
    }
  }

  const getVariant = () => {
    switch (status) {
      case "success":
        return "outline" as const
      case "error":
        return "destructive" as const
      default:
        return "secondary" as const
    }
  }

  return (
    <Button
      variant={getVariant()}
      onClick={handleTest}
      disabled={status === "testing"}
    >
      {getButtonContent()}
    </Button>
  )
}
