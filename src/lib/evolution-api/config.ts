/**
 * Evolution API Config
 * Configuración y helpers para Evolution API v2
 */

import type { EvolutionApiConfig, EvolutionResult } from "./types"

/**
 * Genera los headers necesarios para las peticiones
 */
export function getHeaders(config: EvolutionApiConfig): HeadersInit {
  return {
    "Content-Type": "application/json",
    apikey: config.apiKey,
  }
}

/**
 * Traduce errores técnicos a mensajes amigables para el usuario
 */
function translateErrorMessage(errorMessage: string, statusCode: number): string {
  const lowerMessage = errorMessage.toLowerCase()

  // Errores comunes de WhatsApp/Evolution API
  if (lowerMessage.includes('not connected') || lowerMessage.includes('disconnected')) {
    return 'WhatsApp desconectado. Reconecta la instancia e intenta de nuevo.'
  }
  if (lowerMessage.includes('invalid number') || lowerMessage.includes('número inválido')) {
    return 'Número de teléfono inválido'
  }
  if (lowerMessage.includes('not registered') || lowerMessage.includes('not on whatsapp')) {
    return 'El número no está registrado en WhatsApp'
  }
  if (lowerMessage.includes('blocked')) {
    return 'El contacto ha bloqueado este número'
  }
  if (lowerMessage.includes('rate limit') || lowerMessage.includes('too many')) {
    return 'Demasiados mensajes. Espera unos minutos.'
  }
  if (lowerMessage.includes('media') || lowerMessage.includes('image') || lowerMessage.includes('file')) {
    return 'Error al procesar el archivo multimedia'
  }
  if (lowerMessage.includes('timeout')) {
    return 'El servidor tardó demasiado en responder'
  }

  // Mensajes por código de estado
  const statusMessages: Record<number, string> = {
    400: 'Datos inválidos para enviar el mensaje',
    401: 'Error de autenticación con el servidor',
    403: 'Sin permisos para realizar esta acción',
    404: 'Instancia de WhatsApp no encontrada',
    409: 'Conflicto: la operación no pudo completarse',
    500: 'Error del servidor. WhatsApp puede estar desconectado.',
    502: 'El servidor no está disponible',
    503: 'Servicio temporalmente no disponible',
  }

  return statusMessages[statusCode] || `Error al enviar mensaje (${statusCode})`
}

/**
 * Maneja las respuestas de la API con mensajes de error en español
 */
export async function handleResponse<T>(
  response: Response
): Promise<EvolutionResult<T>> {
  try {
    const contentType = response.headers.get("content-type")
    const isJson = contentType?.includes("application/json")

    if (!response.ok) {
      let rawError = `Error ${response.status}`

      if (isJson) {
        try {
          const errorData = await response.json()
          rawError = errorData.message || errorData.error || rawError
        } catch {
          rawError = await response.text()
        }
      } else {
        rawError = await response.text()
      }

      // Traducir a mensaje amigable
      const userFriendlyError = translateErrorMessage(rawError, response.status)

      return {
        success: false,
        error: userFriendlyError,
      }
    }

    if (isJson) {
      const data = await response.json()
      return { success: true, data }
    }

    return { success: true, data: {} as T }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error procesando respuesta",
    }
  }
}

/**
 * Valida el nombre de instancia según reglas de Evolution API
 */
export function validateInstanceName(name: string): {
  valid: boolean
  error?: string
} {
  if (!name?.trim()) {
    return { valid: false, error: "El nombre de instancia no puede estar vacío" }
  }

  if (name.length > 50) {
    return { valid: false, error: "El nombre no puede exceder 50 caracteres" }
  }

  const validPattern = /^[a-zA-Z0-9-_]+$/
  if (!validPattern.test(name)) {
    return {
      valid: false,
      error: "Solo letras, números, guiones y guiones bajos permitidos",
    }
  }

  return { valid: true }
}

/**
 * Genera el nombre de instancia
 * Formato: clientSlug-instanceSlug
 */
export function generateInstanceName(
  clientSlug: string,
  instanceSlug: string
): string {
  return `${clientSlug}-${instanceSlug}`
}

/**
 * Extrae el código QR de una respuesta
 */
export function extractQRCode(response: {
  qrcode?: { code: string; base64: string }
  code?: string
  base64?: string
}): { code: string; base64: string } | null {
  if (response.qrcode?.code && response.qrcode?.base64) {
    return { code: response.qrcode.code, base64: response.qrcode.base64 }
  }

  if (response.code && response.base64) {
    return { code: response.code, base64: response.base64 }
  }

  return null
}

/**
 * Crea configuración desde un EvolutionServer de la BD
 */
export function createConfigFromServer(server: {
  url: string
  apiKey: string
}): EvolutionApiConfig {
  return {
    baseUrl: server.url,
    apiKey: server.apiKey,
  }
}
