/**
 * Evolution API Instances
 * Funciones para gestionar instancias de WhatsApp en Evolution API
 */

import { z } from "zod"
import type {
  EvolutionApiConfig,
  EvolutionResult,
  InstanceInfo,
  CreateInstanceResponse,
  ConnectionStateResponse,
  SuccessResponse,
} from "./types"
import {
  createInstanceSchema,
  setPresenceSchema,
  type CreateInstanceData,
  type SetPresenceData,
} from "./schemas"
import { getHeaders, handleResponse } from "./config"

/**
 * Crea una nueva instancia de WhatsApp
 */
export async function createInstance(
  data: CreateInstanceData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<CreateInstanceResponse>> {
  try {
    const validated = createInstanceSchema.parse(data)

    const response = await fetch(`${config.baseUrl}/instance/create`, {
      method: "POST",
      headers: getHeaders(config),
      body: JSON.stringify(validated),
    })

    return await handleResponse<CreateInstanceResponse>(response)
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
        error instanceof Error ? error.message : "Error creando instancia",
    }
  }
}

/**
 * Lista todas las instancias o filtra por nombre/id
 */
export async function fetchInstances(
  config: EvolutionApiConfig,
  filters?: { instanceName?: string; instanceId?: string }
): Promise<EvolutionResult<InstanceInfo[]>> {
  try {
    const params = new URLSearchParams()
    if (filters?.instanceName) params.set("instanceName", filters.instanceName)
    if (filters?.instanceId) params.set("instanceId", filters.instanceId)

    const url = `${config.baseUrl}/instance/fetchInstances${params.toString() ? `?${params}` : ""}`

    const response = await fetch(url, {
      method: "GET",
      headers: getHeaders(config),
    })

    return await handleResponse<InstanceInfo[]>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error obteniendo instancias",
    }
  }
}

/**
 * Obtiene información de una instancia específica por nombre
 * Retorna el objeto directamente (no array)
 *
 * Nota: La API de Evolution puede devolver 'name' o 'instanceName' dependiendo
 * del endpoint y versión. Esta función maneja ambos casos.
 */
export async function fetchInstanceByName(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<InstanceInfo>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/fetchInstances?instanceName=${instanceName}`,
      {
        method: "GET",
        headers: getHeaders(config),
      }
    )

    const result = await handleResponse<InstanceInfo[]>(response)

    if (result.success && result.data.length > 0) {
      // La API puede devolver 'name' en lugar de 'instanceName'
      // Buscar por ambos campos
      const instance = result.data.find(
        (i) => i.instanceName === instanceName || i.name === instanceName
      ) || result.data[0] // Fallback al primero si el filtro ya lo hizo

      return {
        success: true,
        data: instance,
      }
    } else {
      return {
        success: false,
        error: "Instancia no encontrada",
      }
    }
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error obteniendo información de instancia",
    }
  }
}

/**
 * Obtiene el estado de conexión de una instancia
 */
export async function getConnectionState(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<ConnectionStateResponse>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/connectionState/${instanceName}`,
      {
        method: "GET",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<ConnectionStateResponse>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error obteniendo estado de conexión",
    }
  }
}

/**
 * Conecta una instancia y genera código QR
 */
export async function connectInstance(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<CreateInstanceResponse>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/connect/${instanceName}`,
      {
        method: "GET",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<CreateInstanceResponse>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error conectando instancia",
    }
  }
}

/**
 * Reinicia una instancia
 */
export async function restartInstance(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<ConnectionStateResponse>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/restart/${instanceName}`,
      {
        method: "PUT",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<ConnectionStateResponse>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error reiniciando instancia",
    }
  }
}

/**
 * Desconecta WhatsApp de una instancia (logout)
 */
export async function logoutInstance(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SuccessResponse>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/logout/${instanceName}`,
      {
        method: "DELETE",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<SuccessResponse>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error desconectando instancia",
    }
  }
}

/**
 * Elimina una instancia completamente
 */
export async function deleteInstance(
  instanceName: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SuccessResponse>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/instance/delete/${instanceName}`,
      {
        method: "DELETE",
        headers: getHeaders(config),
      }
    )

    return await handleResponse<SuccessResponse>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Error eliminando instancia",
    }
  }
}

/**
 * Establece el estado de presencia (online/offline)
 */
export async function setPresence(
  instanceName: string,
  data: SetPresenceData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<void>> {
  try {
    const validated = setPresenceSchema.parse(data)

    const response = await fetch(
      `${config.baseUrl}/instance/setPresence/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify(validated),
      }
    )

    return await handleResponse<void>(response)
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
        error instanceof Error
          ? error.message
          : "Error actualizando presencia",
    }
  }
}
