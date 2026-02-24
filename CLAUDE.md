# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Comunicarse siempre en español con el usuario.**

# SaaS Template (Starter Kit)

## Tech Stack
- **Framework**: Next.js 16 (App Router) + React 19
- **Database**: Prisma 7 + PostgreSQL (Neon serverless adapter)
- **Auth**: NextAuth v5 beta (OTP-based credential authentication)
- **UI**: Tailwind CSS 4 + shadcn/ui (new-york style)
- **Package Manager**: pnpm

## Architecture

### Multi-tenant
- All data is scoped by `clientId`
- Always filter queries by clientId for tenant isolation
- Use `verifyAccess(slug)` via `requireClientMember` from `@/lib/client-auth`

### Routes
- `/c/[slug]` — Client dashboard (multi-tenant)
- `/admin` — Superadmin panel
- `/login` — OTP-based authentication
- `/profile` — User profile management
- `/invite/[token]` — Superadmin invitation acceptance
- `/invite/client/[token]` — Client user invitation acceptance

### Services Pattern
- Services are **functions** (never classes)
- Prisma is ONLY used inside services (`@/services/*`)
- Server Actions return `ActionResult<T>`: `{ success: true; data?: T } | { success: false; error: string }`

### Key Patterns
- RSC by default, `'use client'` only when needed
- Validations use Zod schemas in `@/lib/validations/*`
- File uploads via Vercel Blob (`@/services/upload-service`)
- Evolution API integration for WhatsApp (`@/lib/evolution-api/*`)
- AES-256-GCM encryption for API keys (`@/lib/encryption`)

## Commands
- `pnpm dev` — Start development server
- `pnpm build` — Build for production
- `pnpm typecheck` — Run TypeScript type checking
- `pnpm lint` — Run ESLint
- `pnpm db:generate` — Generate Prisma client
- `pnpm db:migrate` — Run database migrations
- `pnpm db:push` — Push schema to database
- `pnpm db:studio` — Open Prisma Studio

## Environment Variables
See `.env.example` for required environment variables.
