# Plan: SaaS Template RC

## Contexto

Crear un proyecto template basado en la arquitectura y patrones de OnMind (`/home/raphael/desarrollo/onmind`), extrayendo las partes genéricas reutilizables y dejando placeholders donde van las funcionalidades específicas de cada proyecto. El template incluirá WhatsApp integration (Evolution API), multi-tenancy con slug, sistema de admin/superadmin, conversaciones, contactos y gestión de usuarios por cliente.

## Stack (idéntico a OnMind)

- Next.js 16 + React 19 (App Router)
- Prisma 6 + PostgreSQL (Neon serverless con PrismaNeon adapter)
- NextAuth v5 beta (OTP-based auth)
- Tailwind CSS 4 + shadcn/ui
- SWR para fetching client-side
- sonner para toasts
- lucide-react para iconos
- react-hook-form + zod para formularios
- Resend para emails
- pnpm

## Arquitectura (de OnMind)

```
UI (RSC por defecto) → Server Actions → Services → Prisma
                     ↘ API Routes (solo webhooks/cron/external)
```

## Fases de Implementación

### Fase 1: Setup Base y Dependencias

1. **Instalar dependencias** (copiar del package.json de OnMind las genéricas):
   - `@prisma/client`, `@prisma/adapter-neon`, `prisma`
   - `next-auth@5.0.0-beta.30`, `jose`
   - Radix UI primitives (dialog, dropdown, avatar, label, select, separator, slot, switch, tabs, tooltip, popover, checkbox, scroll-area)
   - `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`
   - `lucide-react`, `sonner`, `next-themes`
   - `@hookform/resolvers`, `react-hook-form`, `zod`
   - `swr`, `resend`, `@react-email/components`
   - `date-fns`, `date-fns-tz`
   - `input-otp` (para OTP login)
   - `@tanstack/react-table`
   - `cmdk` (command menu)
   - `@vercel/blob` (para uploads)

2. **Configuración base**:
   - `next.config.ts` con serverActions bodySizeLimit: '5MB'
   - `globals.css` con shadcn/ui theme variables
   - `components.json` para shadcn
   - `prisma.config.ts`
   - `.env.example` con todas las variables necesarias

3. **shadcn/ui components**: Instalar los componentes usados en OnMind (button, card, input, label, dialog, dropdown-menu, avatar, badge, separator, skeleton, tabs, tooltip, popover, select, switch, form, table, scroll-area, sheet, sidebar, command, checkbox, alert-dialog, textarea, calendar, pagination, progress, alert, radio-group, collapsible)

### Fase 2: Infraestructura Core

1. **`src/lib/prisma.ts`** — PrismaNeon adapter con retry helper (copiar de OnMind)
2. **`src/lib/auth.ts`** — NextAuth v5 config con OTP credentials (copiar de OnMind)
3. **`src/lib/client-auth.ts`** — Helpers de auth por cliente: `requireClientAdmin`, `requireClientMember`, `getClientUserRole` (copiar de OnMind)
4. **`src/lib/utils.ts`** — cn() helper + utilities genéricas
5. **`src/lib/validations/`** — Schemas Zod base
6. **`src/proxy.ts`** — Request interception (Next.js 16 proxy, reemplazo de middleware) con auth check, admin guard, client membership check (copiar de OnMind)
7. **`src/app/api/auth/[...nextauth]/route.ts`** — Auth route handler

### Fase 3: Prisma Schema (genérico)

Archivo: `prisma/schema.prisma`

Modelos:
- **User** — id, email, name, image, role (superadmin enum), isOnboarded, isActive, timestamps
- **OtpToken** — id, token, userId, expiresAt, usedAt, timestamps
- **Client** — id, name, slug (unique), description, image, settings (Json), isActive, evolutionServerId?, timestamps
- **ClientUser** — id, userId, clientId, role (ClientRole: admin/operator), timestamps. Unique: [userId, clientId]
- **EvolutionServer** — id, name (unique), url, apiKey, isActive, allowedIps?, timestamps
- **WhatsappInstance** — id, instanceId (unique), instanceName (unique), name, slug, phoneNumber?, profileName?, profilePictureUrl?, isActive, isResponseEnabled, clientId, evolutionServerId, timestamps
- **SuperadminInvitation** — id, email, token (unique), expiresAt, invitedById, acceptedAt?, name?, timestamps
- **ClientUserInvitation** — id, email, name?, token (unique), role, expiresAt, acceptedAt?, clientId, invitedById, timestamps
- **Contact** — id, firstName, lastName?, phone, email?, isActive, clientId, profilePictureUrl?, timestamps. Unique: [clientId, phone]
- **Conversation** — id, clientId, contactId, whatsappInstanceId?, status (ACTIVE/ARCHIVED/BLOCKED), lastMessageAt?, metadata (Json), timestamps
- **Message** — id, conversationId, role (user/assistant/system), type (INBOUND/MANUAL/EXTERNAL/SYSTEM), evolutionMessageId? (unique), metadata (Json), timestamps
- **MessagePart** — id, messageId, type (TEXT/IMAGE/AUDIO/VIDEO/DOCUMENT), content (Json), order, fileUrl?, fileName?, fileSize?, mimeType?, timestamps

Enums: Role, ClientRole, ConversationStatus, MessageRole, MessageType, MessagePartType

### Fase 4: Services Layer

Directorio: `src/services/`

- **`auth-service.ts`** — createOtpToken, verifyOtpToken, sendOtpEmail
- **`user-service.ts`** — getUserByEmail, getUserById, getUserClients, getUserClientRole, getAllActiveClients, getUserRoleAndFirstClient, updateUserProfile
- **`client-service.ts`** — getClientBySlug, getRecentClients, createClient, updateClient, getClientSettings, checkUserAccessToClient, getAllClients
- **`client-user-service.ts`** — getClientUsers, countClientAdmins, addUserToClient, removeUserFromClient, updateClientUserRole
- **`invitation-service.ts`** — createSuperadminInvitation, acceptSuperadminInvitation
- **`client-user-invitation-service.ts`** — createClientUserInvitation, acceptClientUserInvitation, getPendingClientUserInvitations, revokeInvitation
- **`contact-service.ts`** — getContacts (con paginación y filtros), getContactById, createContact, updateContact, toggleContactActive
- **`conversation-service.ts`** — getConversations (con cursor pagination), getConversationWithMessages, createConversation
- **`message-service.ts`** — getMessages, createMessage, types UIMessage
- **`conversation-read-service.ts`** — markAsRead, getUnreadCounts
- **`evolution-server-service.ts`** — CRUD de servidores
- **`whatsapp-instance-service.ts`** — CRUD instancias, getInstancesForClient
- **`email-service.ts`** — sendOtpEmail, sendInvitationEmail
- **`upload-service.ts`** — uploadFile (Vercel Blob)

### Fase 5: Componentes Compartidos

Directorio: `src/components/`

- **`theme-provider.tsx`** — ThemeProvider de next-themes (copiar de OnMind)
- **`theme-toggle.tsx`** — Toggle dark/light mode (copiar de OnMind)
- **`providers/session-provider.tsx`** — SessionProvider wrapper (copiar de OnMind)
- **`shared/page-header.tsx`** — Header reutilizable de páginas
- **`shared/empty-state.tsx`** — Componente de estado vacío
- **`shared/loading-spinner.tsx`** — Spinner genérico
- **`shared/confirm-dialog.tsx`** — Dialog de confirmación
- **`shared/data-table.tsx`** — DataTable genérica con TanStack
- **`shared/data-table-pagination.tsx`** — Paginación de tablas
- **`shared/data-table-column-header.tsx`** — Header de columnas sorteable
- **`shared/logo.tsx`** — Logo placeholder del proyecto
- **`emails/otp-email.tsx`** — Email template para OTP
- **`emails/superadmin-invitation-email.tsx`** — Email de invitación superadmin
- **`emails/client-user-invitation-email.tsx`** — Email de invitación usuario cliente
- **`icons/whatsapp-icon.tsx`** — Icono de WhatsApp

### Fase 6: Root Layout y Auth Pages

1. **`src/app/layout.tsx`** — Root layout con SessionProvider, ThemeProvider, Toaster, Geist fonts (copiar de OnMind)
2. **`src/app/page.tsx`** — Redirección simple: si auth → dashboard (admin o primer cliente), si no → /login
3. **`src/app/login/page.tsx`** + **`login-form.tsx`** — Login con OTP (email + código)
4. **`src/app/profile/page.tsx`** + **`profile-form.tsx`** — Edición de perfil (nombre, imagen)
5. **`src/app/invite/[token]/page.tsx`** — Aceptación de invitación superadmin
6. **`src/app/invite/client/[token]/page.tsx`** — Aceptación de invitación a cliente

### Fase 7: Admin Section (/admin)

Layout: `src/app/admin/layout.tsx` — SidebarProvider + AdminSidebar + AdminHeader + content area con overflow control

**Componentes admin:**
- **`components/admin/admin-sidebar.tsx`** — Server component que fetch datos
- **`components/admin/admin-sidebar-client.tsx`** — Client component con shadcn Sidebar: nav items (Dashboard, Clientes, Servidores WA, Instancias WA, Usuarios, Configuración) + clientes recientes + avatar/dropdown footer
- **`components/admin/admin-header.tsx`** — SidebarTrigger + app name + ThemeToggle

**Páginas admin:**
- `/admin` — Dashboard admin (stats cards placeholder)
- `/admin/clients` — Listado de clientes (DataTable)
- `/admin/clients/new` — Crear cliente
- `/admin/clients/[id]` — Detalle de cliente
- `/admin/clients/[id]/edit` — Editar cliente
- `/admin/evolution-servers` — Listado servidores Evolution
- `/admin/evolution-servers/new` — Crear servidor
- `/admin/evolution-servers/[id]` — Detalle servidor
- `/admin/evolution-servers/[id]/edit` — Editar servidor
- `/admin/whatsapp-instances` — Listado instancias WhatsApp (todas)
- `/admin/users` — Listado usuarios superadmin + invitaciones pendientes
- `/admin/users/new` — Invitar superadmin
- `/admin/settings` — Configuración global

Cada página con actions.ts para server actions.

### Fase 8: Client Section (/c/[slug])

**Layout:** `src/app/c/[slug]/layout.tsx`
- Verificación de acceso (session + client + role)
- AppSidebar (sidebar primario icon-only w-16) + contenido principal
- MobileNavigation para responsive
- overflow-hidden en contenedores para sidebar estable

**Componentes client:**
- **`components/client/app-sidebar.tsx`** — Sidebar primario icon-only (w-16) con tooltips: Home, Contactos, Conversaciones, Usuarios, Configuración
- **`components/client/navigation-config.ts`** — Config de nav items primarios
- **`components/client/user-avatar.tsx`** — Avatar con dropdown: perfil, panel admin (si superadmin), cambiar cliente, cerrar sesión
- **`components/client/client-selector.tsx`** — Selector de cliente (logo del cliente como trigger)
- **`components/client/mobile-navigation.tsx`** — Nav móvil
- **`components/client/client-settings-form.tsx`** — Form de config del cliente

**Páginas client:**
- `/c/[slug]` — Dashboard (stats cards genéricas)
- `/c/[slug]/contacts` — Lista de contactos con búsqueda, filtros, paginación. Sin sidebar secundario. Acciones: ver detalle, activar/desactivar
- `/c/[slug]/contacts/[id]` — Detalle de contacto
- `/c/[slug]/conversations` — Lista de conversaciones (sidebar izq w-[380px]) con infinite scroll + empty state derecha. Redirect a primera conversación en desktop.
- `/c/[slug]/conversations/[id]` — Conversación: sidebar conversaciones (izq) + header + message list + message composer (texto, archivos, audio)
- `/c/[slug]/users` — Lista usuarios del cliente + invitaciones pendientes. Roles: admin/operator
- `/c/[slug]/users/new` — Invitar usuario al cliente
- `/c/[slug]/users/[id]/edit` — Editar rol de usuario
- `/c/[slug]/settings` — Configuración del cliente (nombre, descripción, imagen)

### Fase 9: Evolution API Integration

Directorio: `src/lib/evolution-api/`

- **`client.ts`** — HTTP client para Evolution API (fetch wrapper con auth header)
- **`instance.ts`** — Crear, conectar, desconectar, obtener estado, obtener QR
- **`message.ts`** — Enviar texto, imagen, audio, video, documento

**Webhook:**
- `src/app/api/webhooks/evolution/[instanceName]/route.ts` — Recepción de webhooks: mensajes entrantes, cambios de estado de conexión

### Fase 10: WhatsApp Pages (Client)

- `/c/[slug]/whatsapp` — Lista de instancias WhatsApp del cliente
- `/c/[slug]/whatsapp/[id]` — Detalle instancia: estado conexión, QR code, enviar mensaje de prueba

### Fase 11: Documentación (docs/)

- **`docs/architecture.md`** — Arquitectura general, capas, patrones
- **`docs/conventions.md`** — Convenciones de código, naming, estructura de archivos
- **`docs/setup.md`** — Guía de setup para nuevos proyectos basados en este template
- **`docs/database.md`** — Modelos, relaciones, patrones multi-tenant
- **`docs/auth.md`** — Sistema de auth, roles, permisos
- **`docs/whatsapp.md`** — Integración Evolution API, webhooks
- **`docs/ui-patterns.md`** — Patrones UI: sidebars, overflow, responsive, Suspense + Skeleton
- **`CLAUDE.md`** — Instrucciones para agentes AI (basado en el de OnMind, adaptado al template)

### Fase 12: Archivos de Configuración Final

- `.env.example` con todas las variables
- `vercel.json` placeholder
- `.gitignore` actualizado
- `README.md` del template

## Patrones Clave a Replicar

1. **Overflow control**: `h-svh overflow-hidden` en SidebarProvider/root, `overflow-y-auto` solo en el content area
2. **Suspense + Skeleton** en lugar de loading.tsx
3. **Server Actions** con tipo `ActionResult<T> = { success: true; data?: T } | { success: false; error: string }`
4. **verifyAccess(slug)** pattern en actions
5. **RSC by default**, "use client" solo para interactividad
6. **Services como funciones**, nunca clases
7. **Prisma solo en services**
8. **multi-tenant**: siempre filtrar por clientId
9. **Admin sidebar**: shadcn Sidebar colapsable con clientes recientes
10. **Client sidebar**: Icon-only (w-16) con tooltips
11. **Conversations**: Split view (lista izq + detalle derecha), infinite scroll con IntersectionObserver

## Orden de Ejecución Sugerido

Fase 1 → 2 → 3 → 11 (CLAUDE.md primero) → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 (resto docs) → 12

## Verificación

1. `pnpm install` sin errores
2. `pnpm db:generate` genera el client de Prisma
3. `pnpm typecheck` pasa sin errores
4. `pnpm build` compila correctamente
5. `pnpm dev` levanta sin errores
6. Navegar las rutas principales y verificar que renderizan
