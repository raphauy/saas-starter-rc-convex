/**
 * Evolution API Messages
 * Funciones para enviar mensajes a través de Evolution API
 */

import { z } from "zod"
import type {
  EvolutionApiConfig,
  EvolutionResult,
  SendMessageResponse,
} from "./types"
import {
  sendTextSchema,
  sendMediaSchema,
  sendAudioSchema,
  type SendTextData,
  type SendMediaData,
  type SendAudioData,
} from "./schemas"
import { getHeaders, handleResponse } from "./config"

/**
 * Envía un mensaje de texto
 */
export async function sendText(
  instanceName: string,
  data: SendTextData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SendMessageResponse>> {
  try {
    const validated = sendTextSchema.parse(data)

    const response = await fetch(
      `${config.baseUrl}/message/sendText/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify(validated),
      }
    )

    return await handleResponse<SendMessageResponse>(response)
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
          : "Error enviando mensaje de texto",
    }
  }
}

/**
 * Envía un mensaje con media (imagen, video, documento)
 */
export async function sendMedia(
  instanceName: string,
  data: SendMediaData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SendMessageResponse>> {
  try {
    const validated = sendMediaSchema.parse(data)

    const response = await fetch(
      `${config.baseUrl}/message/sendMedia/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify(validated),
      }
    )

    return await handleResponse<SendMessageResponse>(response)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues.map((e) => e.message).join(", "),
      }
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error enviando media",
    }
  }
}

/**
 * Envía un mensaje de audio (PTT - Push to Talk)
 */
export async function sendAudio(
  instanceName: string,
  data: SendAudioData,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SendMessageResponse>> {
  try {
    const validated = sendAudioSchema.parse(data)

    const response = await fetch(
      `${config.baseUrl}/message/sendWhatsAppAudio/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify(validated),
      }
    )

    return await handleResponse<SendMessageResponse>(response)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues.map((e) => e.message).join(", "),
      }
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error enviando audio",
    }
  }
}

/**
 * Envía una imagen con caption opcional
 * Helper de alto nivel
 */
export async function sendImage(
  instanceName: string,
  number: string,
  imageUrl: string,
  caption?: string,
  config?: EvolutionApiConfig
): Promise<EvolutionResult<SendMessageResponse>> {
  if (!config) {
    return { success: false, error: "Configuración de API requerida" }
  }

  return sendMedia(
    instanceName,
    {
      number,
      mediatype: "image",
      mimetype: "image/jpeg",
      media: imageUrl,
      caption: caption || "",
      mentionsEveryOne: false,
    },
    config
  )
}

/**
 * Envía un documento
 * Helper de alto nivel
 */
export async function sendDocument(
  instanceName: string,
  number: string,
  documentUrl: string,
  fileName: string,
  mimetype: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<SendMessageResponse>> {
  return sendMedia(
    instanceName,
    {
      number,
      mediatype: "document",
      mimetype,
      media: documentUrl,
      fileName,
      caption: "",
      mentionsEveryOne: false,
    },
    config
  )
}

/**
 * Obtiene la URL de la foto de perfil de un contacto
 * @param instanceName - Nombre de la instancia
 * @param number - Número de teléfono del contacto (sin @s.whatsapp.net)
 * @param config - Configuración de la API
 */
export async function fetchProfilePictureUrl(
  instanceName: string,
  number: string,
  config: EvolutionApiConfig
): Promise<EvolutionResult<{ profilePictureUrl: string | null }>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/chat/fetchProfilePictureUrl/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify({
          number: number,
        }),
      }
    )

    const result = await handleResponse<{ profilePictureUrl?: string; wpiUrl?: string; profilePicUrl?: string }>(response)

    if (result.success) {
      // La API puede devolver diferentes nombres de campo
      const pictureUrl = result.data.profilePictureUrl || result.data.wpiUrl || result.data.profilePicUrl || null
      return {
        success: true,
        data: { profilePictureUrl: pictureUrl },
      }
    }

    return result as EvolutionResult<{ profilePictureUrl: string | null }>
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error obteniendo foto de perfil",
    }
  }
}

/**
 * Obtiene el base64 de un mensaje multimedia
 * @param instanceName - Nombre de la instancia
 * @param data - { messageId: string } - ID del mensaje
 * @param config - Configuración de la API
 */
export async function getBase64FromMediaMessage(
  instanceName: string,
  data: { messageId: string },
  config: EvolutionApiConfig
): Promise<EvolutionResult<{ base64: string; mimetype?: string }>> {
  try {
    const response = await fetch(
      `${config.baseUrl}/chat/getBase64FromMediaMessage/${instanceName}`,
      {
        method: "POST",
        headers: getHeaders(config),
        body: JSON.stringify({
          message: {
            key: {
              id: data.messageId,
            },
          },
          convertToMp4: false,
        }),
      }
    )

    return await handleResponse<{ base64: string; mimetype?: string }>(response)
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Error obteniendo media del mensaje",
    }
  }
}
