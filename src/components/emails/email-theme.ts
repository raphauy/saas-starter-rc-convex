/**
 * Configuración de colores específica para templates de email
 * Todos los valores están en formato HEX para máxima compatibilidad con clientes de email
 */
export const EMAIL_COLORS = {
  // Backgrounds
  pageBackground: '#f4f4f5', // zinc-100
  cardBackground: '#ffffff',

  // Primary colors
  primary: '#0d9488', // teal-600
  primaryLight: '#ccfbf1', // teal-100

  // Text colors
  textPrimary: '#18181b', // zinc-900
  textSecondary: '#71717a', // zinc-500
  textMuted: '#a1a1aa', // zinc-400
  textWhite: '#ffffff',

  // Borders & dividers
  border: '#e4e4e7', // zinc-200
  divider: '#f4f4f5', // zinc-100

  // States
  info: '#0d9488', // teal-600
  infoBackground: '#f0fdfa', // teal-50
  infoLight: '#f0fdfa', // teal-50

  // Warning/Error states
  warning: '#d97706', // amber-600
  warningLight: '#fef3c7', // amber-100
  error: '#dc2626', // red-600
  errorLight: '#fef2f2', // red-50

  // Sections
  headerBackground: '#0d9488', // teal-600
  footerBackground: '#fafafa', // zinc-50
  mutedSection: '#f4f4f5', // zinc-100
} as const

/**
 * Utilidades de estilo inline para React Email
 */
export const EMAIL_INLINE_STYLES = {
  headerSection: {
    backgroundColor: EMAIL_COLORS.headerBackground,
    color: EMAIL_COLORS.textWhite,
    textAlign: 'center' as const,
    padding: '16px 0',
  },

  pageContainer: {
    backgroundColor: EMAIL_COLORS.pageBackground,
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
  },

  cardContainer: {
    backgroundColor: EMAIL_COLORS.cardBackground,
    borderRadius: '8px',
    border: `1px solid ${EMAIL_COLORS.border}`,
    overflow: 'hidden',
  },

  infoAlert: {
    backgroundColor: EMAIL_COLORS.infoLight,
    border: `1px solid ${EMAIL_COLORS.info}`,
    borderRadius: '6px',
    padding: '12px',
  },

  codeSection: {
    backgroundColor: EMAIL_COLORS.mutedSection,
    border: `2px dashed ${EMAIL_COLORS.border}`,
    borderRadius: '8px',
    padding: '12px 16px',
    textAlign: 'center' as const,
  },

  footerSection: {
    backgroundColor: EMAIL_COLORS.footerBackground,
    borderTop: `1px solid ${EMAIL_COLORS.border}`,
    padding: '12px 16px',
  },
} as const

export type EmailColor = keyof typeof EMAIL_COLORS
export type EmailInlineStyle = keyof typeof EMAIL_INLINE_STYLES
