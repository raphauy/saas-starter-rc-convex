"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Loader2, CheckCircle2, XCircle, Wifi } from "lucide-react"
import { toast } from "sonner"

interface TestConnectionButtonProps {
  serverId: string
}

export function TestConnectionButton({ serverId }: TestConnectionButtonProps) {
  const [status, setStatus] = useState<"idle" | "testing" | "success" | "error">("idle")

  const handleTest = async () => {
    setStatus("testing")
    // Test connection is not available as a Convex function (would need an action)
    // For now, show a placeholder message
    toast.info("La prueba de conexion no esta disponible desde Convex aun")
    setStatus("idle")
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
            Conectado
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
            Probar conexion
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
