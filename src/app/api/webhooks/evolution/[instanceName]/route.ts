import { NextRequest, NextResponse } from "next/server"
import { fetchAction } from "convex/nextjs"
import { api } from "@/convex/_generated/api"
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
 * Valida IP y payload, luego delega el procesamiento a Convex
 */
export async function POST(request: NextRequest, { params }: Props) {
  const { instanceName } = await params
  const clientIp = getClientIp(request.headers)

  // 1. Parsear payload
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    console.warn(`Payload inválido para ${instanceName}`)
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
  }

  // 2. Validar estructura
  if (!validateWebhookPayload(payload)) {
    console.warn(`Estructura de payload inválida para ${instanceName}`)
    return NextResponse.json({ error: "Invalid payload structure" }, { status: 400 })
  }

  console.log(`WEBHOOK: ${instanceName} | ${payload.event} | IP: ${clientIp}`)

  // 3. Procesar evento en Convex
  try {
    await fetchAction(api.webhooks.processWebhookEvent, {
      instanceName,
      event: payload.event.toLowerCase(),
      data: payload.data,
    })
  } catch (error) {
    console.error(`Error procesando webhook ${payload.event}:`, error)
    return NextResponse.json(
      { error: "Internal processing error", event: payload.event },
      { status: 500 }
    )
  }

  return NextResponse.json({
    status: "processed",
    instance: instanceName,
    event: payload.event,
  })
}

/**
 * GET - Health check
 */
export async function GET(_request: NextRequest, { params }: Props) {
  const { instanceName } = await params
  return NextResponse.json({
    instanceName,
    status: "webhook endpoint active",
  })
}
