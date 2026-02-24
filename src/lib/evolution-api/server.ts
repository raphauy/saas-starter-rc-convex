/**
 * Evolution API Server
 * Funciones para obtener información del servidor Evolution API
 */

import type { EvolutionApiConfig, EvolutionResult, ServerInfo } from "./types"
import { getHeaders, handleResponse } from "./config"

/**
 * Obtiene información del servidor Evolution API
 * Útil para verificar conectividad y versión
 */
export async function getInformation(
  config: EvolutionApiConfig
): Promise<EvolutionResult<ServerInfo>> {
  try {
    const response = await fetch(`${config.baseUrl}/`, {
      method: "GET",
      headers: getHeaders(config),
    })

    return await handleResponse<ServerInfo>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error conectando con Evolution API",
    }
  }
}
