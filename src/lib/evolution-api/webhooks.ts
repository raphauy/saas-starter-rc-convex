/**
 * Evolution API Webhooks
 * Funciones para configurar webhooks en Evolution API
 */

import { z } from "zod"
import type { EvolutionApiConfig, EvolutionResult, WebhookConfig } from "./types"
import { setWebhookSchema, type SetWebhookData } from "./schemas"
import { getHeaders, handleResponse } from "./config"

/**
 * Configura el webhook para una instancia
 */
export async function setWebhook(
  instanceName: string,
  data: SetWebhookData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<{ webhook: WebhookConfig }>> {
  try {
    const validated = setWebhookSchema.parse(data)

    // Evolution API v2 requiere que los datos estén envueltos en un objeto "webhook"
    const response = await fetch(
      `${config.baseUrl}/webhook/set/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify({ webhook: validated }),
      }
    )

    return await handleResponse<{ webhook: WebhookConfig }>(response)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues.map((e) => e.message).join(", "),
      }
    }
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error configurando webhook",
    }
  }
}

/**
 * Obtiene la configuración actual del webhook
 */
export async function getWebhook(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<WebhookConfig>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/webhook/find/${instanceName}`,
      {
        method: "GET",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<WebhookConfig>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error obteniendo webhook",
    }
  }
}

/**
 * Configura webhook para la aplicación con eventos predeterminados
 * Helper específico para la plataforma
 */
export async function setAppWebhook(
  instanceName: string,
  config: EvolutionApiConfig,
  options?: { enabled?: boolean; customUrl?: string }
): Promise<EvolutionResult<{ webhook: WebhookConfig }>> {
  const baseAppUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const webhookUrl =
    options?.customUrl ||
    `${baseAppUrl}/api/webhooks/evolution/${instanceName}`

  console.log(`[setAppWebhook] Configurando webhook para ${instanceName}`)
  console.log(`[setAppWebhook] URL: ${webhookUrl}`)
  console.log(`[setAppWebhook] Enabled: ${options?.enabled ?? true}`)

  const result = await setWebhook(
    instanceName,
    {
      enabled: options?.enabled ?? true,
      url: webhookUrl,
      webhookByEvents: false,
      webhookBase64: false,
      events: [
        "CONNECTION_UPDATE",
        "MESSAGES_UPSERT",
        "MESSAGES_UPDATE",
        "QRCODE_UPDATED",
      ],
    },
    config
  )

  if (result.success) {
    console.log(`[setAppWebhook] Webhook configurado exitosamente para ${instanceName}`)
  } else {
    console.error(`[setAppWebhook] Error configurando webhook para ${instanceName}:`, result.error)
  }

  return result
}
