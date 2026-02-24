/**
 * Evolution API Settings
 * Funciones para configurar settings de instancias en Evolution API
 */

import { z } from "zod"
import type {
  EvolutionApiConfig,
  EvolutionResult,
  InstanceSettings,
} from "./types"
import { setSettingsSchema, type SetSettingsData } from "./schemas"
import { getHeaders, handleResponse } from "./config"

/**
 * Configura los settings de una instancia
 */
export async function setSettings(
  instanceName: string,
  data: SetSettingsData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<{ settings: InstanceSettings }>> {
  try {
    const validated = setSettingsSchema.parse(data)

    const response = await fetch(
      `${config.baseUrl}/settings/set/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify(validated),
      }
    )

    return await handleResponse<{ settings: InstanceSettings }>(response)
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
        error instanceof Error ? error.message : "Error configurando settings",
    }
  }
}

/**
 * Obtiene los settings actuales de una instancia
 */
export async function getSettings(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<InstanceSettings>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/settings/find/${instanceName}`,
      {
        method: "GET",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<InstanceSettings>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error obteniendo settings",
    }
  }
}

/**
 * Configura settings predeterminados para la aplicación
 */
export async function setAppDefaultSettings(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<{ settings: InstanceSettings }>> {
  return setSettings(
    instanceName,
    {
      rejectCall: false,
      msgCall: "",
      groupsIgnore: true,
      alwaysOnline: false,
      readMessages: false,
      readStatus: false,
      syncFullHistory: false,
    },
    config
  )
}
