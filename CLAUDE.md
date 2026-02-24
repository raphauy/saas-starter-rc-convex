# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Comunicarse siempre en español con el usuario.**

# SaaS Template (Starter Kit)

## Tech Stack
- **Framework**: Next.js 16 (App Router) + React 19
- **Backend**: Convex (database, auth, real-time, file storage)
- **Auth**: Convex Auth (OTP-based email authentication via Resend)
- **UI**: Tailwind CSS 4 + shadcn/ui (new-york style)
- **Package Manager**: pnpm

## Architecture

### Multi-tenant
- All data is scoped by `clientId`
- Always filter queries by clientId for tenant isolation
- Use `requireClientMember` / `requireClientAdmin` from `convex/lib/auth.ts`

### Routes
- `/c/[slug]` — Client dashboard (multi-tenant)
- `/admin` — Superadmin panel
- `/login` — OTP-based authentication
- `/profile` — User profile management
- `/invite/[token]` — Superadmin invitation acceptance
- `/invite/client/[token]` — Client user invitation acceptance

### Convex Backend Pattern
- Backend logic lives in `convex/` directory as queries, mutations, and actions
- Schema defined in `convex/schema.ts`
- Auth helpers in `convex/lib/auth.ts`
- Node.js-dependent code uses `"use node"` directive (e.g., `convex/emails.ts`)
- No server actions — frontend calls Convex functions directly via `useQuery`/`useMutation`

### Import Aliases
- `@/*` → `./src/*` (Next.js source code)
- `@convex/_generated/*` → `./convex/_generated/*` (Convex generated types)
- In `src/` files, import Convex API as `from '@convex/_generated/api'` (NOT `@/convex/`)
- The `convex/` directory is excluded from Next.js typecheck (has its own tsconfig)

### Key Patterns
- `'use client'` components with `useQuery`/`useMutation` from `convex/react`
- Real-time reactivity — data updates automatically, no `revalidatePath` needed
- Validations use Zod schemas in `@/lib/validations/*` (client-side only)
- File uploads via Convex storage (`generateUploadUrl` mutation)
- Evolution API integration for WhatsApp (webhook processed via `convex/webhooks.ts`)
- Auth middleware in `src/proxy.ts` using `convexAuthNextjsMiddleware`

## Commands
- `pnpm dev` — Start Next.js development server
- `npx convex dev` — Start Convex development server (run alongside pnpm dev)
- `pnpm build` — Build for production
- `pnpm typecheck` — Run TypeScript type checking
- `pnpm lint` — Run ESLint

## Environment Variables
- `CONVEX_DEPLOYMENT` — Convex deployment identifier
- `NEXT_PUBLIC_CONVEX_URL` — Convex deployment URL
- Convex env vars (set via `npx convex env set`): `RESEND_API_KEY`, `EMAIL_FROM`, `APP_NAME`, `SITE_URL`, `JWT_PRIVATE_KEY`, `JWKS`
