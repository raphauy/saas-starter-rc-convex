import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
  Tailwind,
} from "@react-email/components"
import { EMAIL_COLORS, EMAIL_INLINE_STYLES } from "./email-theme"

interface ClientUserInvitationEmailProps {
  invitedUserEmail?: string
  inviterName?: string
  clientName?: string
  clientImage?: string | null
  role?: string
  acceptUrl?: string
  appName?: string
  expiresInDays?: number
}

export default function ClientUserInvitationEmail({
  invitedUserEmail = "usuario@ejemplo.com",
  inviterName = "Admin",
  clientName = "Mi Empresa",
  clientImage,
  role = "Operador",
  acceptUrl = "https://ejemplo.com/invite/client/token123",
  appName = "SaaS App",
  expiresInDays = 7,
}: ClientUserInvitationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        {inviterName} te ha invitado a unirte a {clientName} en {appName}
      </Preview>
      <Tailwind>
        <Body style={EMAIL_INLINE_STYLES.pageContainer}>
          <Container className="mx-auto w-[580px] max-w-full px-4 py-4">
            <Section style={EMAIL_INLINE_STYLES.cardContainer}>
              {/* Header */}
              <Section style={EMAIL_INLINE_STYLES.headerSection}>
                <Container className="px-4">
                  <Heading
                    className="text-lg font-bold"
                    style={{
                      color: EMAIL_COLORS.textWhite,
                      margin: 0,
                      fontSize: "18px",
                      fontWeight: "bold",
                    }}
                  >
                    {appName}
                  </Heading>
                  <Text
                    className="mt-1 mb-0 text-sm opacity-90"
                    style={{
                      color: EMAIL_COLORS.textWhite,
                      fontSize: "14px",
                      margin: "4px 0 0 0",
                      opacity: 0.9,
                    }}
                  >
                    Invitación a {clientName}
                  </Text>
                </Container>
              </Section>

              {/* Main content */}
              <Section className="px-4 pt-4 pb-3">
                {/* Client Avatar */}
                {clientImage && (
                  <Section className="mb-4 text-center">
                    <Img
                      src={clientImage}
                      alt={clientName}
                      width="64"
                      height="64"
                      style={{
                        borderRadius: "50%",
                        margin: "0 auto",
                        objectFit: "cover",
                      }}
                    />
                  </Section>
                )}

                <Heading
                  className="mt-0 mb-3 text-xl font-semibold"
                  style={{
                    color: EMAIL_COLORS.textPrimary,
                    fontSize: "20px",
                    fontWeight: "600",
                    margin: "0 0 12px 0",
                  }}
                >
                  Has sido invitado
                </Heading>

                <Text
                  className="mb-4 text-base leading-6"
                  style={{
                    color: EMAIL_COLORS.textSecondary,
                    lineHeight: "1.6",
                    fontSize: "16px",
                    margin: "0 0 16px 0",
                  }}
                >
                  <strong style={{ color: EMAIL_COLORS.textPrimary }}>
                    {inviterName}
                  </strong>{" "}
                  te ha invitado a unirte a{" "}
                  <strong style={{ color: EMAIL_COLORS.textPrimary }}>
                    {clientName}
                  </strong>{" "}
                  en {appName} como{" "}
                  <strong style={{ color: EMAIL_COLORS.primary }}>
                    {role}
                  </strong>
                  .
                </Text>

                <Text
                  className="mb-4 text-sm leading-6"
                  style={{
                    color: EMAIL_COLORS.textSecondary,
                    lineHeight: "1.6",
                    fontSize: "14px",
                    margin: "0 0 16px 0",
                  }}
                >
                  {role === "Administrador"
                    ? "Como administrador podrás gestionar usuarios, contactos, campañas y configuraciones del equipo."
                    : "Como operador podrás gestionar contactos, conversaciones y ejecutar campañas del equipo."}
                </Text>

                {/* Call to action button */}
                <Section className="mb-6 text-center">
                  <Button
                    href={acceptUrl}
                    className="inline-block rounded-lg px-6 py-3 text-base font-semibold no-underline"
                    style={{
                      backgroundColor: EMAIL_COLORS.primary,
                      color: EMAIL_COLORS.textWhite,
                      borderRadius: "8px",
                      padding: "12px 24px",
                      fontSize: "16px",
                      fontWeight: "600",
                      textDecoration: "none",
                    }}
                  >
                    Aceptar Invitación
                  </Button>
                </Section>

                <Text
                  className="mb-4 text-center text-xs leading-4"
                  style={{
                    color: EMAIL_COLORS.textSecondary,
                    fontSize: "12px",
                    lineHeight: "1.4",
                    textAlign: "center",
                    margin: "0 0 16px 0",
                  }}
                >
                  Si el botón no funciona, copia y pega el siguiente enlace en
                  tu navegador:
                </Text>

                <Section
                  className="mb-4 rounded-lg p-3"
                  style={{
                    backgroundColor: EMAIL_COLORS.mutedSection,
                    border: `1px solid ${EMAIL_COLORS.border}`,
                    borderRadius: "6px",
                    padding: "12px",
                    margin: "0 0 16px 0",
                  }}
                >
                  <Text
                    className="m-0 font-mono text-xs"
                    style={{
                      color: EMAIL_COLORS.primary,
                      fontSize: "12px",
                      margin: 0,
                      fontFamily: "monospace",
                      wordBreak: "break-all",
                    }}
                  >
                    {acceptUrl}
                  </Text>
                </Section>

                {/* Expiration notice */}
                <Section style={EMAIL_INLINE_STYLES.infoAlert}>
                  <Text
                    className="m-0 text-xs font-medium"
                    style={{
                      color: EMAIL_COLORS.info,
                      fontSize: "12px",
                      margin: 0,
                      fontWeight: "500",
                    }}
                  >
                    Esta invitación expirará en {expiresInDays} día
                    {expiresInDays !== 1 ? "s" : ""}. Asegúrate de aceptarla
                    antes de que caduque.
                  </Text>
                </Section>

                <Text
                  className="mb-3 mt-4 text-xs leading-4"
                  style={{
                    color: EMAIL_COLORS.textSecondary,
                    fontSize: "12px",
                    lineHeight: "1.4",
                    margin: "16px 0 12px 0",
                  }}
                >
                  Si no conoces a {inviterName} o no esperabas esta invitación,
                  puedes ignorar este email con seguridad.
                </Text>
              </Section>

              {/* Footer */}
              <Section style={EMAIL_INLINE_STYLES.footerSection}>
                <Text
                  className="m-0 text-center text-xs"
                  style={{
                    color: EMAIL_COLORS.textSecondary,
                    fontSize: "12px",
                    textAlign: "center",
                    margin: 0,
                  }}
                >
                  Esta invitación fue enviada a {invitedUserEmail} por{" "}
                  {inviterName} desde {appName}.
                </Text>
                <Text
                  className="mt-1 mb-0 text-center text-xs"
                  style={{
                    color: EMAIL_COLORS.textMuted,
                    fontSize: "12px",
                    textAlign: "center",
                    margin: "4px 0 0 0",
                  }}
                >
                  © {new Date().getFullYear()} {appName}. Todos los derechos
                  reservados.
                </Text>
              </Section>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  )
}
