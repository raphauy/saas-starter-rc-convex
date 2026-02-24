import { NextRequest, NextResponse } from "next/server"
import { getWhatsappInstanceByName } from "@/services/whatsapp-instance-service"
import {
  processConnectionUpdate,
  processMessageUpsert,
  processMessageUpdate,
  processQrCodeUpdated,
  type ConnectionUpdateData,
  type MessageData,
} from "@/services/evolution-webhook-service"
import {
  validateWebhookOrigin,
  getClientIp,
  validateWebhookPayload,
} from "@/lib/webhook-security"

interface Props {
  params: Promise<{ instanceName: string }>
}

/**
 * POST - Recibir webhooks de Evolution API
 */
export async function POST(request: NextRequest, { params }: Props) {
  const { instanceName } = await params
  const clientIp = getClientIp(request.headers)

  // 1. Obtener la instancia
  const instance = await getWhatsappInstanceByName(instanceName)

  if (!instance) {
    console.warn(`Webhook para instancia desconocida: ${instanceName}`)
    return NextResponse.json({ error: "Instance not found" }, { status: 404 })
  }

  // 2. Validar IP de origen
  const isValidOrigin = validateWebhookOrigin(
    clientIp,
    instance.evolutionServer?.allowedIps
  )

  if (!isValidOrigin) {
    console.warn(`Webhook rejected - unauthorized IP: ${clientIp}`)
    console.warn(`   Instance: ${instanceName}`)
    console.warn(
      `   Allowed IPs: ${instance.evolutionServer?.allowedIps || "(none configured)"}`
    )
    return NextResponse.json({ error: "Unauthorized origin" }, { status: 403 })
  }

  // 3. Parsear payload
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    console.warn(`Payload inválido para ${instanceName}`)
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
  }

  // 4. Validar estructura
  if (!validateWebhookPayload(payload)) {
    console.warn(`Estructura de payload inválida para ${instanceName}`)
    return NextResponse.json({ error: "Invalid payload structure" }, { status: 400 })
  }

  // 5. Log para debugging
  console.log("EVOLUTION WEBHOOK RECEIVED")
  console.log("Instance Name:", instanceName)
  console.log("Event:", payload.event)
  console.log("Source IP:", clientIp)
  console.log("Timestamp:", new Date().toISOString())
  console.log("Client ID:", instance.clientId)
  console.log("Client:", instance.client.name)
  console.log("Instance:", instance.name)

  // 6. Log payload completo para debugging (solo para messages.upsert)
  if (payload.event.toLowerCase() === "messages.upsert") {
    console.log("PAYLOAD COMPLETO:")
    console.log(JSON.stringify(payload.data, null, 2))
  }

  // 7. Procesar evento según tipo
  try {
    switch (payload.event.toLowerCase()) {
      case "connection.update":
        await processConnectionUpdate(
          instance,
          payload.data as ConnectionUpdateData
        )
        break

      case "messages.upsert":
        await processMessageUpsert(
          instance,
          payload.data as MessageData
        )
        break

      case "messages.update":
        await processMessageUpdate(instance, payload.data)
        break

      case "qrcode.updated":
        await processQrCodeUpdated(instance, payload.data)
        break

      default:
        console.log(`Evento no manejado: ${payload.event}`)
    }
  } catch (error) {
    console.error(`Error procesando webhook ${payload.event}:`, error)
    return NextResponse.json(
      { error: "Internal processing error", event: payload.event },
      { status: 500 }
    )
  }

  // 8. Respuesta inmediata a Evolution API
  return NextResponse.json({
    status: "processed",
    instance: instanceName,
    event: payload.event,
  })
}

/**
 * GET - Health check / debugging
 */
export async function GET(request: NextRequest, { params }: Props) {
  const { instanceName } = await params

  const instance = await getWhatsappInstanceByName(instanceName)

  if (!instance) {
    return NextResponse.json({ error: "Instance not found" }, { status: 404 })
  }

  return NextResponse.json({
    instanceName,
    clientId: instance.clientId,
    clientName: instance.client.name,
    instanceDisplayName: instance.name,
    phoneNumber: instance.phoneNumber,
    status: "webhook endpoint active",
  })
}
