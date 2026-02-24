# SaaS Starter Template

A production-ready, multi-tenant SaaS template built with Next.js 16, React 19, Prisma 7, and Neon PostgreSQL. Includes WhatsApp integration via Evolution API, OTP-based authentication, role-based access control, and a complete admin panel.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript 5 |
| Database | PostgreSQL via [Neon](https://neon.tech) (serverless) |
| ORM | Prisma 7 with `@prisma/adapter-neon` |
| Auth | NextAuth v5 beta (OTP credentials, JWT sessions) |
| UI | Tailwind CSS 4 + [shadcn/ui](https://ui.shadcn.com) (new-york style) |
| Forms | React Hook Form + Zod |
| Data Tables | TanStack React Table |
| Email | [Resend](https://resend.com) |
| File Storage | [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) |
| WhatsApp | [Evolution API](https://doc.evolution-api.com) |
| Encryption | AES-256-GCM (for API keys at rest) |
| Package Manager | pnpm |

## Features

- **Multi-tenant architecture** -- Data isolated per client via `clientId` scoping. URL-based routing (`/c/[slug]`).
- **OTP authentication** -- Passwordless login with email verification codes. No passwords to manage or leak.
- **Role-based access control** -- Superadmin (platform-wide), Client Admin, and Client Operator roles.
- **Invitation system** -- Token-based invitations for both superadmins and client users, with email notifications.
- **WhatsApp integration** -- Connect WhatsApp numbers via Evolution API. Receive and display messages in real-time via webhooks.
- **Contact management** -- Per-client contact database with automatic creation from incoming WhatsApp messages.
- **Conversation tracking** -- Centralized message history with read status tracking and unread counts.
- **Admin dashboard** -- System-wide statistics, user management, client management, and Evolution server configuration.
- **File uploads** -- Image uploads via Vercel Blob for profiles and client logos.
- **Dark mode** -- Light/dark theme toggle via `next-themes`.
- **Responsive design** -- Mobile-friendly layouts with collapsible sidebar navigation.

## Project Structure

```
src/
├── app/
│   ├── (root)             # Landing page
│   ├── login/             # OTP authentication
│   ├── profile/           # User profile management
│   ├── invite/
│   │   ├── [token]/       # Superadmin invitation acceptance
│   │   └── client/[token] # Client user invitation acceptance
│   ├── c/[slug]/          # Client dashboard (multi-tenant)
│   │   ├── contacts/      # Contact management
│   │   ├── conversations/ # Message conversations
│   │   ├── whatsapp/      # WhatsApp instances
│   │   ├── users/         # Client user management
│   │   └── settings/      # Client settings
│   ├── admin/             # Superadmin panel
│   │   ├── users/         # User management
│   │   ├── clients/       # Client management
│   │   ├── evolution-servers/  # Evolution API servers
│   │   ├── whatsapp-instances/ # Global instances view
│   │   └── settings/      # System settings
│   └── api/
│       ├── auth/          # NextAuth endpoints
│       └── webhooks/      # Evolution API webhooks
├── components/
│   ├── ui/                # shadcn/ui components
│   ├── admin/             # Admin panel components
│   ├── client/            # Client dashboard components
│   ├── shared/            # Reusable components (data-table, image-upload, etc.)
│   ├── emails/            # React Email templates
│   └── profile/           # Profile form
├── services/              # Business logic (Prisma access layer)
├── lib/
│   ├── auth.ts            # NextAuth configuration
│   ├── client-auth.ts     # Tenant access verification
│   ├── prisma.ts          # Prisma client with Neon adapter
│   ├── encryption.ts      # AES-256-GCM encrypt/decrypt
│   ├── evolution-api/     # Evolution API client library
│   └── validations/       # Zod schemas
├── hooks/                 # Custom React hooks
└── types/                 # TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- A [Neon](https://neon.tech) PostgreSQL database (or any PostgreSQL instance)

### 1. Clone and install

```bash
git clone <repo-url>
cd saas-starter-rc-neon
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your values:

```env
# Application
APP_NAME="My SaaS"

# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@host:5432/database?sslmode=require"

# Auth (generate with: openssl rand -base64 32)
AUTH_SECRET="your-random-secret"
AUTH_URL="http://localhost:3000"

# Encryption (generate with: openssl rand -hex 32)
ENCRYPTION_KEY="64-hex-characters-here"

# Email (https://resend.com)
RESEND_API_KEY="re_xxxxxxxxxxxx"
EMAIL_FROM="noreply@yourdomain.com"

# File storage (https://vercel.com/docs/storage/vercel-blob)
BLOB_READ_WRITE_TOKEN="vercel_blob_xxxxxxxxxxxx"
```

> In development, OTP codes are printed to the console instead of sending emails. No `RESEND_API_KEY` needed locally.

### 3. Set up the database

```bash
pnpm db:migrate    # Run migrations
```

### 4. Seed initial data (optional)

```bash
pnpm dlx tsx prisma/seed.ts
```

This creates a default superadmin user.

### 5. Start developing

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm typecheck` | Run TypeScript type checking |
| `pnpm lint` | Run ESLint |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Run database migrations |
| `pnpm db:push` | Push schema to database (no migration) |
| `pnpm db:studio` | Open Prisma Studio |

## Architecture

### Multi-tenancy

All tenant data is scoped by `clientId`. Access is verified at the route level using:

- `requireClientMember(slug)` -- Ensures the user belongs to the client
- `requireClientAdmin(slug)` -- Ensures the user is an admin of the client

Superadmins bypass these checks and have access to all clients.

### Services Pattern

Business logic lives in `src/services/`. Services are plain functions (never classes) and are the only layer that accesses Prisma directly.

```
Route/Action -> Service -> Prisma -> Database
```

### Server Actions

All mutations use Next.js Server Actions with a consistent return type:

```typescript
type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }
```

### Data Model

```
User (global)
 └── ClientUser (membership) ──> Client (tenant)
                                   ├── Contact
                                   ├── Conversation ──> Message ──> MessagePart
                                   └── WhatsappInstance ──> EvolutionServer
```

### Authentication Flow

1. User enters email
2. Server generates a 6-digit OTP and sends it via email (or logs to console in dev)
3. User enters OTP code
4. Server verifies OTP and creates a JWT session
5. User is redirected based on role (superadmin -> `/admin`, client user -> `/c/[slug]`)

### WhatsApp Integration

The platform connects to WhatsApp via [Evolution API](https://doc.evolution-api.com):

1. Admin configures Evolution servers and creates WhatsApp instances
2. Users scan QR code to connect their WhatsApp number
3. Incoming messages arrive via webhooks and are stored as conversations
4. Contacts are auto-created from incoming messages
5. Connection/disconnection events trigger email notifications to superadmins

## Deployment

Optimized for deployment on [Vercel](https://vercel.com):

1. Connect your repository to Vercel
2. Set all environment variables from `.env.example`
3. Vercel auto-detects Next.js and deploys

For other platforms, ensure:
- Node.js 18+ runtime
- PostgreSQL database accessible from the server
- `pnpm build` as the build command
- `pnpm start` as the start command

## License

Private -- not licensed for redistribution.
