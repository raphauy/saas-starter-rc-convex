/**
 * Webhook Security
 * Utilidades para validar y securizar webhooks entrantes
 */

/**
 * Valida que la IP de origen del webhook esté en la lista de IPs permitidas.
 * Si no hay IPs configuradas, permite cualquier origen.
 *
 * @param clientIp - IP del request entrante
 * @param allowedIps - String con IPs separadas por coma (o null/undefined)
 * @returns true si la IP es válida, false si no
 */
export function validateWebhookOrigin(
  clientIp: string,
  allowedIps: string | null | undefined
): boolean {
  // Si no hay IPs configuradas, permitir todo
  if (!allowedIps || allowedIps.trim() === "") {
    return true
  }

  // En desarrollo, permitir localhost siempre
  if (process.env.NODE_ENV === "development") {
    const localhostIps = ["127.0.0.1", "::1", "localhost", "unknown"]
    if (localhostIps.includes(clientIp)) {
      return true
    }
  }

  // Parsear IPs permitidas
  const allowedList = allowedIps
    .split(",")
    .map((ip) => ip.trim())
    .filter((ip) => ip.length > 0)

  // Verificar si la IP del cliente está en la lista
  const isValid = allowedList.includes(clientIp)

  if (!isValid) {
    console.warn(`IP ${clientIp} no está en lista permitida: ${allowedIps}`)
  }

  return isValid
}

/**
 * Extrae la IP del cliente desde los headers del request
 */
export function getClientIp(headers: Headers): string {
  // Intentar obtener IP real detrás de proxy/CDN
  const forwardedFor = headers.get("x-forwarded-for")
  if (forwardedFor) {
    // x-forwarded-for puede contener múltiples IPs: client, proxy1, proxy2
    const firstIp = forwardedFor.split(",")[0]?.trim()
    if (firstIp) return firstIp
  }

  // Alternativas comunes
  const realIp = headers.get("x-real-ip")
  if (realIp) return realIp

  const cfConnectingIp = headers.get("cf-connecting-ip")
  if (cfConnectingIp) return cfConnectingIp

  return "unknown"
}

/**
 * Valida que el payload del webhook tenga la estructura esperada
 */
export function validateWebhookPayload(payload: unknown): payload is {
  event: string
  instance: string
  data: unknown
} {
  if (typeof payload !== "object" || payload === null) return false
  const p = payload as Record<string, unknown>
  return typeof p.event === "string" && typeof p.instance === "string"
}
