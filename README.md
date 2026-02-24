# SaaS Starter Template (Convex)

A production-ready, multi-tenant SaaS template built with Next.js 16, React 19, and Convex. Includes WhatsApp integration via Evolution API, OTP-based authentication, role-based access control, and a complete admin panel. All data is real-time by default.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript 5 |
| Backend | [Convex](https://convex.dev) (database, auth, real-time, file storage, scheduling) |
| Auth | [Convex Auth](https://labs.convex.dev/auth) (OTP via email) |
| UI | Tailwind CSS 4 + [shadcn/ui](https://ui.shadcn.com) (new-york style) |
| Forms | React Hook Form + Zod |
| Data Tables | TanStack React Table |
| Email | [Resend](https://resend.com) + [React Email](https://react.email) |
| WhatsApp | [Evolution API](https://doc.evolution-api.com) |
| Encryption | AES-256-GCM (for API keys at rest) |
| Package Manager | pnpm |

## Features

- **Multi-tenant architecture** -- Data isolated per client via `clientId` scoping. URL-based routing (`/c/[slug]`).
- **Real-time by default** -- All queries are reactive. Conversations, messages, and unread counts update instantly.
- **OTP authentication** -- Passwordless login with email verification codes via Convex Auth.
- **Role-based access control** -- Superadmin (platform-wide), Client Admin, and Client Operator roles.
- **Invitation system** -- Token-based invitations for both superadmins and client users, with email notifications.
- **WhatsApp integration** -- Connect WhatsApp numbers via Evolution API. Receive and display messages in real-time via webhooks.
- **Contact management** -- Per-client contact database with automatic creation from incoming WhatsApp messages.
- **Conversation tracking** -- Centralized message history with read status tracking and unread counts.
- **Admin dashboard** -- System-wide statistics, user management, client management, and Evolution server configuration.
- **File uploads** -- Image uploads via Convex file storage for profiles and client logos.
- **Dark mode** -- Light/dark theme toggle via `next-themes`.
- **Responsive design** -- Mobile-friendly layouts with collapsible sidebar navigation.

## Project Structure

```
convex/
├── schema.ts                  # Data model definition
├── auth.ts                    # Convex Auth configuration
├── auth.config.ts             # Auth providers config
├── users.ts                   # User queries + mutations
├── clients.ts                 # Client queries + mutations
├── clientUsers.ts             # Multi-tenant memberships
├── contacts.ts                # Contact management
├── conversations.ts           # Conversations (real-time)
├── messages.ts                # Messages
├── conversationReadStatuses.ts
├── whatsappInstances.ts       # WhatsApp instance management
├── evolutionServers.ts        # Evolution API servers
├── invitations.ts             # Superadmin invitations
├── clientUserInvitations.ts   # Client user invitations
├── emails.ts                  # Email sending actions (Resend)
├── files.ts                   # File upload/storage
├── webhooks.ts                # Webhook processing
├── adminStats.ts              # Admin statistics
├── systemConfig.ts            # System configuration
├── seed.ts                    # Database seeding
├── http.ts                    # HTTP endpoints (Convex Auth)
└── lib/
    ├── auth.ts                # Auth helpers (requireUser, requireClientAdmin, etc.)
    └── ResendOTP.ts           # OTP email provider

src/
├── app/
│   ├── (root)                 # Landing page
│   ├── login/                 # OTP authentication
│   ├── profile/               # User profile management
│   ├── invite/
│   │   ├── [token]/           # Superadmin invitation acceptance
│   │   └── client/[token]     # Client user invitation acceptance
│   ├── c/[slug]/              # Client dashboard (multi-tenant)
│   │   ├── contacts/          # Contact management
│   │   ├── conversations/     # Message conversations
│   │   ├── whatsapp/          # WhatsApp instances
│   │   ├── users/             # Client user management
│   │   └── settings/          # Client settings
│   ├── admin/                 # Superadmin panel
│   │   ├── users/             # User management
│   │   ├── clients/           # Client management
│   │   ├── evolution-servers/ # Evolution API servers
│   │   ├── whatsapp-instances/# Global instances view
│   │   └── settings/          # System settings
│   └── api/
│       └── webhooks/          # Evolution API webhooks
├── components/
│   ├── ui/                    # shadcn/ui components
│   ├── admin/                 # Admin panel components
│   ├── client/                # Client dashboard components
│   ├── shared/                # Reusable components (data-table, image-upload, etc.)
│   ├── emails/                # React Email templates
│   ├── providers/             # ConvexClientProvider
│   └── profile/               # Profile form
├── lib/
│   ├── evolution-api/         # Evolution API client library
│   ├── validations/           # Zod schemas
│   └── utils.ts               # Utility functions
├── hooks/                     # Custom React hooks
└── types/                     # TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- A [Convex](https://convex.dev) account (free tier available)

### 1. Clone and install

```bash
git clone <repo-url>
cd saas-starter-rc-convex
pnpm install
```

### 2. Initialize Convex

```bash
npx convex dev
```

This will prompt you to create a Convex project and generate your `.env.local` with `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL`.

### 3. Configure environment variables

Set these in the Convex dashboard (Settings > Environment Variables) or via CLI:

```bash
npx convex env set RESEND_API_KEY "re_xxxxxxxxxxxx"
npx convex env set EMAIL_FROM "noreply@yourdomain.com"
npx convex env set APP_NAME "My SaaS"
npx convex env set ENCRYPTION_KEY "64-hex-characters-here"  # openssl rand -hex 32
```

Your `.env.local` only needs the Convex connection (auto-generated):

```env
CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-deployment-name.convex.cloud
```

### 4. Seed initial data (optional)

```bash
npx convex run seed:seed
```

This creates a default superadmin user and a demo client.

To promote an existing user to superadmin:

```bash
npx convex run seed:promoteSuperadmin '{"email": "user@example.com"}'
```

### 5. Start developing

Run both processes (in separate terminals):

```bash
npx convex dev       # Convex backend (watches for changes)
pnpm dev             # Next.js frontend
```

Open [http://localhost:3000](http://localhost:3000).

## Available Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm typecheck` | Run TypeScript type checking |
| `pnpm lint` | Run ESLint |
| `npx convex dev` | Start Convex dev server (watches for changes) |
| `npx convex run seed:seed` | Seed database with initial data |
| `npx convex env set KEY value` | Set environment variable in Convex |

## Architecture

### Multi-tenancy

All tenant data is scoped by `clientId`. Access is verified in Convex functions using:

- `requireClientMember(ctx, slug)` -- Ensures the user belongs to the client
- `requireClientAdmin(ctx, slug)` -- Ensures the user is an admin of the client
- `requireSuperadmin(ctx)` -- Ensures the user is a superadmin

Superadmins bypass client checks and have access to all clients.

### Convex Functions

Business logic lives in `convex/*.ts` as queries, mutations, and actions:

```
Frontend (useQuery/useMutation) -> Convex Function -> Convex Database
```

- **Queries**: Read-only, automatically reactive (real-time updates)
- **Mutations**: Read-write, transactional
- **Actions**: Side effects (email sending, external API calls). Use `"use node"` for Node.js APIs.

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
2. Convex Auth generates a 6-digit OTP and sends it via Resend
3. User enters OTP code
4. Convex Auth verifies OTP and creates a session
5. User is redirected based on role (superadmin -> `/admin`, client user -> `/c/[slug]`)

### WhatsApp Integration

The platform connects to WhatsApp via [Evolution API](https://doc.evolution-api.com):

1. Admin configures Evolution servers and creates WhatsApp instances
2. Users scan QR code to connect their WhatsApp number
3. Incoming messages arrive via webhooks and are stored as conversations
4. Contacts are auto-created from incoming messages
5. Connection/disconnection events trigger email notifications to superadmins

## Deployment

### Vercel + Convex (recommended)

1. Deploy Convex to production: `npx convex deploy`
2. Connect your repository to Vercel
3. Set `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` in Vercel environment variables (use production values from `npx convex deploy`)
4. Set all other env vars in the Convex dashboard for the production deployment
5. Deploy

### Other platforms

- Node.js 18+ runtime
- `pnpm build` as the build command
- `pnpm start` as the start command
- Convex runs as a managed service -- no database hosting needed

## License

Private -- not licensed for redistribution.
