import { Resend } from "resend"
import { prisma } from "@/lib/prisma"

const resend = new Resend(process.env.RESEND_API_KEY)
const APP_NAME = process.env.APP_NAME || "SaaS App"

interface SendOtpEmailInput {
  to: string
  otp: string
}

export async function sendOtpEmail(input: SendOtpEmailInput): Promise<void> {
  const { to, otp } = input

  // In development, only log the OTP to console (don't send email)
  if (process.env.NODE_ENV === "development") {
    console.log("\n========================================")
    console.log(`  Código OTP para ${to}: ${otp}`)
    console.log("========================================\n")
    return
  }

  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY no configurada, omitiendo envío de correo")
    return
  }

  const fromEmail = process.env.EMAIL_FROM || `noreply@example.com`

  try {
    await resend.emails.send({
      from: fromEmail,
      to,
      subject: `Tu código de verificación de ${APP_NAME}`,
      text: `Tu código de verificación es: ${otp}\n\nEste código expira en 10 minutos.`,
    })
  } catch (error) {
    console.error("Error al enviar correo OTP:", error)
    throw new Error("No se pudo enviar el correo de verificación")
  }
}

// Invitations

interface SendSuperadminInvitationEmailInput {
  to: string
  inviterName: string
  acceptUrl: string
  expiresInDays: number
}

type EmailResult =
  | { success: true; data?: { emailId?: string } }
  | { success: false; error: string }

export async function sendSuperadminInvitationEmail(
  input: SendSuperadminInvitationEmailInput
): Promise<EmailResult> {
  const { to, inviterName, acceptUrl, expiresInDays } = input

  if (process.env.NODE_ENV === "development") {
    console.log("\n" + "=".repeat(60))
    console.log("  INVITACIÓN SUPERADMIN - MODO DEV")
    console.log("=".repeat(60))
    console.log(`  Para: ${to}`)
    console.log(`  Invitado por: ${inviterName}`)
    console.log(`  URL de aceptación: ${acceptUrl}`)
    console.log(`  Expira en: ${expiresInDays} días`)
    console.log("=".repeat(60) + "\n")

    return {
      success: true,
      data: {
        emailId: "dev-mode-no-email-sent",
      },
    }
  }

  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY no configurada, omitiendo envío de correo")
    return {
      success: false,
      error: "RESEND_API_KEY no configurada",
    }
  }

  try {
    const fromEmail = process.env.EMAIL_FROM || "noreply@example.com"

    const result = await resend.emails.send({
      from: fromEmail,
      to,
      subject: `Has sido invitado como Superadmin en ${APP_NAME}`,
      text: `${inviterName} te ha invitado a ser Superadmin en ${APP_NAME}.\n\nAceptar la invitación: ${acceptUrl}\n\nEsta invitación expira en ${expiresInDays} días.`,
    })

    return {
      success: true,
      data: {
        emailId: result.data?.id,
      },
    }
  } catch (error) {
    console.error("Error al enviar correo de invitación de superadmin:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar el correo",
    }
  }
}

export function generateInvitationAcceptUrl(token: string): string {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000"
  return `${baseUrl}/invite/${token}`
}

// Client User Invitations

interface SendClientUserInvitationEmailInput {
  to: string
  inviterName: string
  clientName: string
  clientImage?: string | null
  role: "admin" | "operator"
  acceptUrl: string
  expiresInDays: number
}

export async function sendClientUserInvitationEmail(
  input: SendClientUserInvitationEmailInput
): Promise<EmailResult> {
  const { to, inviterName, clientName, role, acceptUrl, expiresInDays } = input

  const roleLabel = role === "admin" ? "Administrador" : "Operador"

  if (process.env.NODE_ENV === "development") {
    console.log("\n" + "=".repeat(60))
    console.log("  INVITACIÓN USUARIO DE CLIENTE - MODO DEV")
    console.log("=".repeat(60))
    console.log(`  Para: ${to}`)
    console.log(`  Invitado por: ${inviterName}`)
    console.log(`  Cliente: ${clientName}`)
    console.log(`  Rol: ${roleLabel}`)
    console.log(`  URL de aceptación: ${acceptUrl}`)
    console.log(`  Expira en: ${expiresInDays} días`)
    console.log("=".repeat(60) + "\n")

    return {
      success: true,
      data: {
        emailId: "dev-mode-no-email-sent",
      },
    }
  }

  if (!process.env.RESEND_API_KEY) {
    console.warn("RESEND_API_KEY no configurada, omitiendo envío de correo")
    return {
      success: false,
      error: "RESEND_API_KEY no configurada",
    }
  }

  try {
    const fromEmail = process.env.EMAIL_FROM || "noreply@example.com"

    const result = await resend.emails.send({
      from: fromEmail,
      to,
      subject: `Has sido invitado a ${clientName} en ${APP_NAME}`,
      text: `${inviterName} te ha invitado a unirte a ${clientName} como ${roleLabel} en ${APP_NAME}.\n\nAceptar la invitación: ${acceptUrl}\n\nEsta invitación expira en ${expiresInDays} días.`,
    })

    return {
      success: true,
      data: {
        emailId: result.data?.id,
      },
    }
  } catch (error) {
    console.error("Error al enviar correo de invitación de usuario de cliente:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar el correo",
    }
  }
}

export function generateClientInvitationAcceptUrl(token: string): string {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000"
  return `${baseUrl}/invite/client/${token}`
}

// WhatsApp Notifications

interface SendWhatsappDisconnectionEmailInput {
  clientName: string
  instanceName: string
  instanceDisplayName: string
  phoneNumber?: string | null
}

interface SendWhatsappConnectionEmailInput {
  clientName: string
  instanceName: string
  instanceDisplayName: string
  phoneNumber?: string | null
  profileName?: string | null
}

export async function sendWhatsappDisconnectionEmail(
  input: SendWhatsappDisconnectionEmailInput
): Promise<EmailResult> {
  const { clientName, instanceName, instanceDisplayName, phoneNumber } = input

  const superadmins = await prisma.user.findMany({
    where: {
      role: "superadmin",
      isActive: true,
    },
    select: {
      email: true,
    },
  })

  if (superadmins.length === 0) {
    return {
      success: false,
      error: "No hay superadmins activos para notificar",
    }
  }

  const superadminEmails = superadmins.map((s) => s.email)

  console.log(`[Desconexión WhatsApp] ${instanceDisplayName} (${clientName}) - Notificando a ${superadminEmails.length} superadmins`)

  if (!process.env.RESEND_API_KEY) {
    return {
      success: false,
      error: "RESEND_API_KEY no configurada",
    }
  }

  try {
    const fromEmail = process.env.EMAIL_FROM || "noreply@example.com"

    const result = await resend.emails.send({
      from: fromEmail,
      to: superadminEmails,
      subject: `[Alerta] WhatsApp desconectado: ${instanceDisplayName} - ${clientName}`,
      text: `La instancia de WhatsApp "${instanceDisplayName}" (${instanceName}) del cliente "${clientName}" se ha desconectado.\n\nTeléfono: ${phoneNumber || "N/D"}\nFecha: ${new Date().toISOString()}`,
    })

    return {
      success: true,
      data: {
        emailId: result.data?.id,
      },
    }
  } catch (error) {
    console.error("Error al enviar correo de desconexión de WhatsApp:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar el correo",
    }
  }
}

export async function sendWhatsappConnectionEmail(
  input: SendWhatsappConnectionEmailInput
): Promise<EmailResult> {
  const { clientName, instanceName, instanceDisplayName, phoneNumber, profileName } = input

  const superadmins = await prisma.user.findMany({
    where: {
      role: "superadmin",
      isActive: true,
    },
    select: {
      email: true,
    },
  })

  if (superadmins.length === 0) {
    return {
      success: false,
      error: "No hay superadmins activos para notificar",
    }
  }

  const superadminEmails = superadmins.map((s) => s.email)

  console.log(`[Conexión WhatsApp] ${instanceDisplayName} (${clientName}) - Notificando a ${superadminEmails.length} superadmins`)

  if (!process.env.RESEND_API_KEY) {
    return {
      success: false,
      error: "RESEND_API_KEY no configurada",
    }
  }

  try {
    const fromEmail = process.env.EMAIL_FROM || "noreply@example.com"

    const result = await resend.emails.send({
      from: fromEmail,
      to: superadminEmails,
      subject: `WhatsApp conectado: ${instanceDisplayName} - ${clientName}`,
      text: `La instancia de WhatsApp "${instanceDisplayName}" (${instanceName}) del cliente "${clientName}" se ha conectado.\n\nTeléfono: ${phoneNumber || "N/D"}\nPerfil: ${profileName || "N/D"}\nFecha: ${new Date().toISOString()}`,
    })

    return {
      success: true,
      data: {
        emailId: result.data?.id,
      },
    }
  } catch (error) {
    console.error("Error al enviar correo de conexión de WhatsApp:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al enviar el correo",
    }
  }
}
