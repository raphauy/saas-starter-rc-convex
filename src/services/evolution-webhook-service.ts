/**
 * Evolution Webhook Service
 * Procesamiento de webhooks de Evolution API
 */

import { prisma } from "@/lib/prisma"
import { decrypt } from "@/lib/encryption"
import * as evolutionApi from "@/lib/evolution-api"
import { fetchProfilePictureUrl, createConfigFromServer } from "@/lib/evolution-api"
import { sendWhatsappDisconnectionEmail } from "@/services/email-service"
import { getOrCreateConversation } from "@/services/conversation-service"
import { createContact } from "@/services/contact-service"
import {
  createInboundMessage,
  createExternalMessage,
  findByEvolutionMessageId,
} from "@/services/message-service"
import { notifyAllClientUsers } from "@/services/conversation-read-service"
import type { WhatsappInstance, Client, EvolutionServer, MessagePartType } from "@prisma/client"
import { Prisma } from "@prisma/client"

// =====================
// PHONE NORMALIZATION
// =====================

/**
 * Normaliza un número de teléfono eliminando caracteres no numéricos
 * y asegurando formato consistente
 */
function normalizePhone(phone: string): string {
  // Eliminar todo excepto dígitos y el signo +
  const cleaned = phone.replace(/[^\d+]/g, "")
  // Si no empieza con +, agregar +
  if (!cleaned.startsWith("+")) {
    return `+${cleaned}`
  }
  return cleaned
}

// =====================
// RETRY HELPER (para DB cold starts)
// =====================

/**
 * Ejecuta una función con reintentos automáticos para errores de conexión a BD
 * Útil cuando la BD está dormida y necesita "despertarse"
 */
async function withDatabaseRetry<T>(
  fn: () => Promise<T>,
  options: { maxRetries?: number; delayMs?: number; context?: string } = {}
): Promise<T> {
  const { maxRetries = 3, delayMs = 1000, context = "operación" } = options

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      // Verificar si es error de conexión a BD (P1001 = Can't reach database server)
      const isPrismaConnectionError =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P1001"

      // También manejar otros errores de conexión comunes
      const isConnectionError =
        isPrismaConnectionError ||
        (error instanceof Error && (
          error.message.includes("Can't reach database server") ||
          error.message.includes("Connection refused") ||
          error.message.includes("ECONNREFUSED")
        ))

      if (isConnectionError && attempt < maxRetries) {
        console.log(`BD no disponible (${context}), reintentando en ${delayMs}ms... (intento ${attempt}/${maxRetries})`)
        await new Promise(resolve => setTimeout(resolve, delayMs))
        continue
      }

      // Si no es error de conexión o ya agotamos reintentos, lanzar
      throw error
    }
  }

  // TypeScript necesita esto aunque nunca se alcanza
  throw new Error("Max retries exceeded")
}

// =====================
// TIPOS
// =====================

export interface ConnectionUpdateData {
  state?: string
  statusReason?: number
}

export interface MessageData {
  key: {
    remoteJid: string
    fromMe: boolean
    id: string
  }
  pushName?: string
  message?: {
    conversation?: string
    extendedTextMessage?: {
      text?: string
    }
    imageMessage?: {
      caption?: string
      mimetype?: string
    }
    videoMessage?: {
      caption?: string
      mimetype?: string
    }
    audioMessage?: {
      mimetype?: string
      seconds?: number
    }
    documentMessage?: {
      fileName?: string
      mimetype?: string
    }
    stickerMessage?: unknown
    contactMessage?: {
      displayName?: string
    }
    locationMessage?: {
      degreesLatitude?: number
      degreesLongitude?: number
    }
    reactionMessage?: {
      text?: string
    }
  }
  messageType?: string
  messageTimestamp?: number
}

export type WhatsappInstanceWithRelations = WhatsappInstance & {
  client: Client & {
    evolutionServer: EvolutionServer | null
  }
}

// =====================
// MEDIA HELPERS
// =====================

/**
 * Obtiene extensión de archivo a partir del tipo MIME
 */
function getExtensionFromMimeType(mimeType: string): string {
  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/3gpp": "3gp",
    "audio/ogg": "ogg",
    "audio/mpeg": "mp3",
    "audio/mp4": "m4a",
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  }
  return extensions[mimeType] || "bin"
}

// =====================
// PROCESADORES DE EVENTOS
// =====================

/**
 * Procesa actualización de conexión
 */
export async function processConnectionUpdate(
  instance: WhatsappInstanceWithRelations,
  data: ConnectionUpdateData
): Promise<void> {
  const state = data.state

  console.log(`Connection update for ${instance.instanceName}: ${state}`)

  if (state === "open") {
    // Instancia conectada - actualizar info del perfil
    await updateProfileInfo(instance)
    console.log(`Instance ${instance.instanceName} connected`)
  }

  if (state === "close") {
    // Esperar para verificar si es desconexión temporal
    await new Promise((resolve) => setTimeout(resolve, 10000))

    // Verificar estado actual
    const currentState = await getInstanceState(instance)
    if (currentState !== "open") {
      // Guardar info del teléfono antes de limpiar
      const phoneNumber = instance.phoneNumber

      await clearProfileInfo(instance.id)
      console.log(`Instance ${instance.instanceName} disconnected`)

      // Enviar email de notificación a superadmins
      try {
        await sendWhatsappDisconnectionEmail({
          clientName: instance.client.name,
          instanceName: instance.instanceName,
          instanceDisplayName: instance.name,
          phoneNumber,
        })
      } catch (error) {
        console.error("Error enviando email de desconexión:", error)
      }
    }
  }
}

/**
 * Extrae el contenido del mensaje según su tipo
 */
function extractMessageContent(message: MessageData["message"]): string {
  if (!message) return "(sin contenido)"

  if (message.conversation) return message.conversation
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text
  if (message.imageMessage) {
    return message.imageMessage.caption
      ? `[Imagen] ${message.imageMessage.caption}`
      : "[Imagen]"
  }
  if (message.videoMessage) {
    return message.videoMessage.caption
      ? `[Video] ${message.videoMessage.caption}`
      : "[Video]"
  }
  if (message.audioMessage) {
    const seconds = message.audioMessage.seconds || 0
    return `[Audio ${seconds}s]`
  }
  if (message.documentMessage) {
    return `[Documento] ${message.documentMessage.fileName || "archivo"}`
  }
  if (message.stickerMessage) return "[Sticker]"
  if (message.contactMessage) {
    return `[Contacto] ${message.contactMessage.displayName || "sin nombre"}`
  }
  if (message.locationMessage) {
    return `[Ubicación] ${message.locationMessage.degreesLatitude}, ${message.locationMessage.degreesLongitude}`
  }
  if (message.reactionMessage) {
    return `[Reacción] ${message.reactionMessage.text || ""}`
  }

  return "(tipo no soportado)"
}

/**
 * Extrae el número de teléfono del JID
 */
function extractPhoneFromJid(jid: string): string {
  return jid.split("@")[0]
}

/**
 * Procesa mensaje entrante - Guardar en BD
 */
export async function processMessageUpsert(
  instance: WhatsappInstanceWithRelations,
  data: MessageData
): Promise<void> {
  const rawPhone = extractPhoneFromJid(data.key.remoteJid)
  const phone = normalizePhone(rawPhone)
  const contentPreview = extractMessageContent(data.message)
  const timestamp = data.messageTimestamp
    ? new Date(data.messageTimestamp * 1000)
    : new Date()
  const timestampStr = timestamp.toLocaleString("es-UY", {
    timeZone: "America/Montevideo",
  })

  console.log("MESSAGE UPSERT")
  console.log("Instance:", instance.instanceName)
  console.log("Client:", instance.client.name)
  console.log("Phone:", phone)
  console.log("PushName:", data.pushName || "(sin nombre)")
  console.log("FromMe:", data.key.fromMe)
  console.log("MessageType:", data.messageType)
  console.log("Timestamp:", timestampStr)
  console.log("Content:", contentPreview)
  console.log("MessageId:", data.key.id)

  // Usar withDatabaseRetry para manejar DB cold starts
  await withDatabaseRetry(
    async () => {
      // 1. Verificar si ya procesamos este mensaje (idempotencia)
      const existing = await findByEvolutionMessageId(data.key.id)
      if (existing) {
        console.log("Mensaje ya procesado:", data.key.id)
        return
      }

      // 2. Buscar contacto por teléfono (primero exacto, luego flexible para datos legacy)
      let contact = await prisma.contact.findFirst({
        where: {
          clientId: instance.clientId,
          phone: phone,
        },
      })

      // Fallback: buscar con endsWith para contactos con formato legacy
      if (!contact) {
        const phoneSuffix = rawPhone.replace(/^\+/, '')
        contact = await prisma.contact.findFirst({
          where: {
            clientId: instance.clientId,
            OR: [
              { phone: { endsWith: phoneSuffix } },
              { phone: { contains: phoneSuffix } },
            ],
          },
        })
      }

      let contactId: string

      // Helper para obtener foto de perfil
      const getProfilePicture = async (): Promise<string | undefined> => {
        if (!instance.client.evolutionServer) {
          console.log(`No hay evolutionServer configurado para obtener foto de perfil`)
          return undefined
        }
        try {
          const config = createConfigFromServer({
            url: instance.client.evolutionServer.url,
            apiKey: decrypt(instance.client.evolutionServer.apiKey),
          })
          console.log(`Intentando obtener foto de perfil para: ${phone}`)
          const pictureResult = await fetchProfilePictureUrl(instance.instanceName, phone, config)
          if (pictureResult.success) {
            if (pictureResult.data.profilePictureUrl) {
              console.log(`Foto de perfil obtenida: ${pictureResult.data.profilePictureUrl.substring(0, 60)}...`)
              return pictureResult.data.profilePictureUrl
            } else {
              console.log(`API retornó éxito pero sin URL de foto para: ${phone}`)
            }
          } else {
            console.log(`Error obteniendo foto de perfil: ${pictureResult.error}`)
          }
        } catch (error) {
          console.log(`Excepción obteniendo foto de perfil:`, error)
        }
        return undefined
      }

      if (!contact) {
        // Crear contacto automáticamente con la info del webhook
        console.log(`Creando contacto nuevo para teléfono: ${phone}`)

        // Parsear nombre del pushName
        // Solo usar pushName si el mensaje es ENTRANTE (fromMe: false)
        let firstName: string
        let lastName: string | undefined

        if (data.key.fromMe) {
          // Mensaje enviado desde la instancia: no tenemos el nombre del destinatario
          firstName = phone
          lastName = undefined
          console.log(`Mensaje fromMe=true, usando teléfono como nombre temporal`)
        } else {
          // Mensaje entrante: pushName es el nombre del contacto que envía
          const pushName = data.pushName || "Contacto WhatsApp"
          const nameParts = pushName.trim().split(/\s+/)
          firstName = nameParts[0]
          lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : undefined
        }

        // Obtener foto de perfil
        const profilePictureUrl = await getProfilePicture()

        const newContact = await createContact({
          firstName,
          lastName,
          phone: phone,
          profilePictureUrl,
          clientId: instance.clientId,
        })
        contactId = newContact.id
        console.log(`Contacto creado: ${firstName} ${lastName || ""} (${phone})`)
      } else {
        contactId = contact.id
        console.log(`Contacto existente encontrado: ${contact.firstName} ${contact.lastName || ""} (${phone})`)

        // Si el contacto existe, verificar si hay que actualizar foto o nombre
        const updateData: { profilePictureUrl?: string; firstName?: string; lastName?: string | null } = {}

        // Si no tiene foto, intentar obtenerla
        if (!contact.profilePictureUrl) {
          console.log(`Contacto sin foto, intentando obtener de Evolution API...`)
          const profilePictureUrl = await getProfilePicture()
          if (profilePictureUrl) {
            updateData.profilePictureUrl = profilePictureUrl
          }
        }

        // Si el mensaje es entrante y el nombre del contacto es el teléfono, actualizar con pushName
        if (!data.key.fromMe && data.pushName && contact.firstName === phone) {
          const nameParts = data.pushName.trim().split(/\s+/)
          updateData.firstName = nameParts[0]
          updateData.lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : null
          console.log(`Actualizando nombre de contacto: ${phone} -> ${data.pushName}`)
        }

        // Aplicar actualizaciones si hay cambios
        if (Object.keys(updateData).length > 0) {
          await prisma.contact.update({
            where: { id: contact.id },
            data: updateData,
          })
          if (updateData.profilePictureUrl) {
            console.log(`Foto de perfil actualizada para contacto existente`)
          }
        }
      }

      // 3. Procesar partes del mensaje ANTES de crear conversación
      const parts = await processMessageParts(instance, data)

      if (parts.length === 0) {
        const messageKeys = data.message ? Object.keys(data.message) : []
        console.log(`Tipo de mensaje no soportado. Keys: ${messageKeys.join(', ')}`)
        return
      }

      // 4. Obtener o crear conversación (solo si hay partes válidas)
      const conversation = await getOrCreateConversation(
        instance.clientId,
        contactId,
        instance.id
      )

      // 5. Crear mensaje en BD
      if (data.key.fromMe) {
        // Mensaje enviado desde WhatsApp Web o dispositivo
        await createExternalMessage(
          conversation.id,
          data.key.id,
          parts,
          timestamp
        )
        console.log("Mensaje externo guardado")

        // 6. Notificar a usuarios del cliente (incrementar unreadCount)
        await notifyAllClientUsers(conversation.id, instance.clientId)
      } else {
        // Mensaje entrante del contacto
        await createInboundMessage({
          conversationId: conversation.id,
          evolutionMessageId: data.key.id,
          parts,
          metadata: {
            pushName: data.pushName,
          },
          createdAt: timestamp,
        })
        console.log("Mensaje entrante guardado")

        // 6. Notificar a usuarios del cliente (incrementar unreadCount)
        await notifyAllClientUsers(conversation.id, instance.clientId)
      }
    },
    { maxRetries: 3, delayMs: 1500, context: "procesando mensaje" }
  ).catch((error) => {
    console.error("Error procesando mensaje:", error)
  })
}

/**
 * Procesa las partes de un mensaje de Evolution API
 */
async function processMessageParts(
  instance: WhatsappInstanceWithRelations,
  data: MessageData
): Promise<Array<{
  type: MessagePartType
  content: Record<string, unknown>
  order?: number
  fileUrl?: string
  fileName?: string
  fileSize?: number
  mimeType?: string
}>> {
  const message = data.message
  const parts: Array<{
    type: MessagePartType
    content: Record<string, unknown>
    order?: number
    fileUrl?: string
    fileName?: string
    fileSize?: number
    mimeType?: string
  }> = []

  if (!message) {
    return parts
  }

  // Texto simple
  if (message.conversation) {
    parts.push({
      type: "TEXT",
      content: { text: message.conversation },
      order: 0,
    })
  }

  // Texto extendido
  if (message.extendedTextMessage?.text) {
    parts.push({
      type: "TEXT",
      content: { text: message.extendedTextMessage.text },
      order: 0,
    })
  }

  // Imagen
  if (message.imageMessage) {
    const mediaInfo = await downloadAndStoreMedia(
      instance,
      data.key.id,
      message.imageMessage.mimetype || "image/jpeg"
    )

    parts.push({
      type: "IMAGE",
      content: {
        caption: message.imageMessage.caption,
      },
      order: 0,
      fileUrl: mediaInfo?.url,
      fileName: mediaInfo?.fileName,
      fileSize: mediaInfo?.fileSize,
      mimeType: message.imageMessage.mimetype || "image/jpeg",
    })
  }

  // Video
  if (message.videoMessage) {
    const mediaInfo = await downloadAndStoreMedia(
      instance,
      data.key.id,
      message.videoMessage.mimetype || "video/mp4"
    )

    parts.push({
      type: "VIDEO",
      content: {
        caption: message.videoMessage.caption,
      },
      order: 0,
      fileUrl: mediaInfo?.url,
      fileName: mediaInfo?.fileName,
      fileSize: mediaInfo?.fileSize,
      mimeType: message.videoMessage.mimetype || "video/mp4",
    })
  }

  // Audio
  if (message.audioMessage) {
    const mediaInfo = await downloadAndStoreMedia(
      instance,
      data.key.id,
      message.audioMessage.mimetype || "audio/ogg"
    )

    parts.push({
      type: "AUDIO",
      content: {
        duration: message.audioMessage.seconds,
      },
      order: 0,
      fileUrl: mediaInfo?.url,
      fileName: mediaInfo?.fileName,
      fileSize: mediaInfo?.fileSize,
      mimeType: message.audioMessage.mimetype || "audio/ogg",
    })
  }

  // Documento
  if (message.documentMessage) {
    const mediaInfo = await downloadAndStoreMedia(
      instance,
      data.key.id,
      message.documentMessage.mimetype || "application/octet-stream"
    )

    parts.push({
      type: "DOCUMENT",
      content: {},
      order: 0,
      fileUrl: mediaInfo?.url,
      fileName: message.documentMessage.fileName || mediaInfo?.fileName,
      fileSize: mediaInfo?.fileSize,
      mimeType: message.documentMessage.mimetype || "application/octet-stream",
    })
  }

  // Sticker
  if (message.stickerMessage) {
    const mediaInfo = await downloadAndStoreMedia(
      instance,
      data.key.id,
      "image/webp"
    )

    parts.push({
      type: "IMAGE",
      content: {},
      order: 0,
      fileUrl: mediaInfo?.url,
      fileName: mediaInfo?.fileName,
      fileSize: mediaInfo?.fileSize,
      mimeType: "image/webp",
    })
  }

  // Contacto (convertir a texto)
  if (message.contactMessage) {
    parts.push({
      type: "TEXT",
      content: { text: `[Contacto compartido] ${message.contactMessage.displayName || "Sin nombre"}` },
      order: 0,
    })
  }

  // Ubicación (convertir a texto)
  if (message.locationMessage) {
    const lat = message.locationMessage.degreesLatitude || 0
    const lng = message.locationMessage.degreesLongitude || 0
    parts.push({
      type: "TEXT",
      content: {
        text: `[Ubicación] https://www.google.com/maps?q=${lat},${lng}`
      },
      order: 0,
    })
  }

  return parts
}

/**
 * Descarga un archivo de Evolution API y lo almacena en Vercel Blob
 */
async function downloadAndStoreMedia(
  instance: WhatsappInstanceWithRelations,
  messageId: string,
  mimeType: string
): Promise<{ url: string; fileName: string; fileSize: number } | null> {
  try {
    if (!instance.client.evolutionServer) {
      console.error("No evolution server configured for instance")
      return null
    }

    const config = evolutionApi.createConfigFromServer({
      url: instance.client.evolutionServer.url,
      apiKey: decrypt(instance.client.evolutionServer.apiKey),
    })

    // Obtener base64 del mensaje
    const result = await evolutionApi.getBase64FromMediaMessage(
      instance.instanceName,
      { messageId },
      config
    )

    if (!result.success || !result.data?.base64) {
      console.error("Failed to download media:", !result.success ? 'Request failed' : 'No base64 data')
      return null
    }

    // Convertir base64 a buffer y subir a Vercel Blob
    const { put } = await import("@vercel/blob")
    const buffer = Buffer.from(result.data.base64, "base64")
    const extension = getExtensionFromMimeType(mimeType)
    const fileName = `${messageId}.${extension}`
    const pathname = `messages/${instance.clientId}/${fileName}`

    const blob = await put(pathname, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: true,
    })

    return {
      url: blob.url,
      fileName,
      fileSize: buffer.length,
    }
  } catch (error) {
    console.error("Error downloading/storing media:", error)
    return null
  }
}

/**
 * Procesa actualización de mensaje (solo log)
 */
export async function processMessageUpdate(
  instance: WhatsappInstanceWithRelations,
  data: unknown
): Promise<void> {
  console.log("MESSAGE UPDATE")
  console.log("Instance:", instance.instanceName)
  console.log("Data:", JSON.stringify(data, null, 2))
}

/**
 * Procesa actualización de QR code (solo log)
 */
export async function processQrCodeUpdated(
  instance: WhatsappInstanceWithRelations,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  data: unknown
): Promise<void> {
  console.log("QR CODE UPDATED")
  console.log("Instance:", instance.instanceName)
  // No guardamos el QR, la UI hace polling
}

// =====================
// HELPERS
// =====================

/**
 * Obtiene el estado actual de la instancia desde Evolution API
 */
async function getInstanceState(
  instance: WhatsappInstanceWithRelations
): Promise<string> {
  if (!instance.client.evolutionServer) return "unknown"

  const config = evolutionApi.createConfigFromServer({
    url: instance.client.evolutionServer.url,
    apiKey: decrypt(instance.client.evolutionServer.apiKey),
  })

  const result = await evolutionApi.getConnectionState(
    instance.instanceName,
    config
  )

  if (!result.success) return "unknown"

  return result.data.instance?.state || "unknown"
}

interface ProfileData {
  phoneNumber: string | null
  profileName: string | null
  profilePictureUrl: string | null
}

/**
 * Actualiza información del perfil desde Evolution API
 * Retorna los datos del perfil si se actualizó correctamente
 */
async function updateProfileInfo(
  instance: WhatsappInstanceWithRelations
): Promise<ProfileData | null> {
  if (!instance.client.evolutionServer) return null

  const config = evolutionApi.createConfigFromServer({
    url: instance.client.evolutionServer.url,
    apiKey: decrypt(instance.client.evolutionServer.apiKey),
  })

  // Esperar un poco para que Evolution API tenga los datos
  await new Promise((resolve) => setTimeout(resolve, 2000))

  // Reintentar hasta 3 veces
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const result = await evolutionApi.fetchInstanceByName(
        instance.instanceName,
        config
      )

      if (!result.success) continue

      const instanceData = result.data

      if (instanceData) {
        // Extraer número de teléfono de múltiples fuentes posibles
        const ownerJid = instanceData.ownerJid || instanceData.owner
        const phoneNumber = ownerJid?.split("@")[0] || instanceData.number || instanceData.phoneNumber || null

        const profileData: ProfileData = {
          phoneNumber: phoneNumber ? `+${phoneNumber}` : null,
          profileName: instanceData.profileName || null,
          profilePictureUrl: instanceData.profilePictureUrl || instanceData.profilePicUrl || null,
        }

        await prisma.whatsappInstance.update({
          where: { id: instance.id },
          data: profileData,
        })

        console.log(`Profile updated: ${profileData.phoneNumber}, name: ${profileData.profileName}`)
        return profileData
      }
    } catch (error) {
      console.error(`Attempt ${attempt} failed:`, error)
      if (attempt < 3) await new Promise((r) => setTimeout(r, 2000))
    }
  }

  return null
}

/**
 * Limpia información del perfil
 */
async function clearProfileInfo(instanceId: string): Promise<void> {
  await prisma.whatsappInstance.update({
    where: { id: instanceId },
    data: {
      phoneNumber: null,
      profileName: null,
      profilePictureUrl: null,
    },
  })
}
