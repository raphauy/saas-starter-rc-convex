---
name: build-with-agent-team
description: Build a project using Claude Code Agent Teams with tmux split panes. Takes a plan document path and optional team size. Use when you want multiple agents collaborating on a build.
argument-hint: [plan-path] [num-agents]
disable-model-invocation: true
---

# Build with Agent Team

You are coordinating a build using Claude Code Agent Teams. Read the plan document, determine the right team structure, spawn teammates, and orchestrate the build.

## Project Stack

This project uses:
- Next.js 16 + React 19 (App Router, RSC by default)
- Prisma 6 + PostgreSQL (Neon serverless with PrismaNeon adapter)
- NextAuth v5 beta (OTP-based auth)
- Tailwind CSS 4 + shadcn/ui
- SWR for client-side fetching
- react-hook-form + zod for forms
- TypeScript strict mode
- pnpm as package manager

## Project Architecture

```
UI (RSC by default) → Server Actions → Services → Prisma
                    ↘ API Routes (only for webhooks/cron/external)
```

Key patterns enforced across ALL agents:
- **Services as functions**, never classes. Prisma ONLY in services.
- **Server Actions** return `ActionResult<T> = { success: true; data?: T } | { success: false; error: string }`
- **`verifyAccess(slug)`** pattern in all client-scoped actions
- **Multi-tenant**: always filter by `clientId`
- **RSC by default**, `"use client"` only for interactivity
- **Overflow control**: `h-svh overflow-hidden` on root, `overflow-y-auto` only on content areas
- **Suspense + Skeleton** instead of `loading.tsx`

## Arguments

- **Plan path**: `$ARGUMENTS[0]` - Path to a markdown file describing what to build
- **Team size**: `$ARGUMENTS[1]` - Number of agents (optional)

## Step 1: Read the Plan

Read the plan document at `$ARGUMENTS[0]`. Understand:
- What are we building?
- What are the major components/layers?
- What phases are defined and their dependencies?
- What models/schemas are involved?

Also read the project's `CLAUDE.md` if it exists — it contains project-specific conventions that ALL agents must follow.

## Step 2: Determine Team Structure

If team size is specified (`$ARGUMENTS[1]`), use that number of agents.

If NOT specified, analyze the plan and determine the optimal team size based on:
- **Number of independent layers** (schema/services, shared components, page sections, integrations)
- **Parallelization potential** (what phases can run simultaneously?)
- **File ownership boundaries** (what directories can be split cleanly?)

**Guidelines for this stack:**
- 2 agents: Schema + services on one side, pages + components on the other
- 3 agents: Infrastructure (schema/services/lib), UI (components/layouts), Pages (routes/actions)
- 4 agents: Infrastructure, Shared UI, Admin section, Client section
- 5+ agents: Above plus dedicated agents for integrations (WhatsApp, email, etc.)

For each agent, define:
1. **Name**: Short, descriptive (e.g., "infrastructure", "admin-ui", "client-pages")
2. **Ownership**: What files/directories they own exclusively
3. **Does NOT touch**: What's off-limits (prevents conflicts)
4. **Key responsibilities**: What they're building

### Natural Ownership Boundaries for Next.js

```
infrastructure agent:  prisma/, src/lib/, src/services/, src/proxy.ts
components agent:      src/components/shared/, src/components/ui/, src/components/emails/
admin agent:           src/app/admin/, src/components/admin/
client agent:          src/app/c/, src/components/client/
auth agent:            src/app/login/, src/app/invite/, src/app/profile/, src/app/api/auth/
integrations agent:    src/lib/evolution-api/, src/app/api/webhooks/
```

These are suggestions — adapt based on the plan's actual phases.

## Step 3: Set Up Agent Team

Enable tmux split panes so each agent is visible:

```
teammateMode: "tmux"
```

## Step 4: Define Contracts

Before spawning agents, the lead reads the plan and defines the integration contracts between layers. This focused upfront work enables all agents to spawn in parallel without diverging on interfaces.

### Map the Contract Chain (Next.js / Prisma Stack)

In this architecture, contracts flow differently than in REST API projects:

```
Prisma Schema → TypeScript types + relations → Services
Services → function signatures + return types → Server Actions
Server Actions → ActionResult<T> shapes → Page Components (RSC)
Components → props interfaces → Pages that compose them
```

### Author the Contracts

From the plan, define each integration contract:

**Prisma → Services contract:**
- Exact model names, fields, types, and relations from the schema
- Enum definitions (shared across all layers)
- Which `include` / `select` patterns services should use
- Multi-tenant filtering: every query scoped by `clientId` where applicable

**Services → Server Actions contract:**
- Function signatures: `functionName(params): Promise<ReturnType>`
- Parameter types (often Zod schemas from `src/lib/validations/`)
- Return types — always wrapped in `ActionResult<T>` for actions
- Error cases and their error messages

**Server Actions → Components contract:**
- Which actions each page calls
- Form field names matching Zod schema fields exactly
- Success/error handling patterns (toast on success, display error on failure)

**Shared Components contract:**
- Props interfaces for reusable components (PageHeader, DataTable, EmptyState, ConfirmDialog)
- Which shadcn/ui primitives are available (don't reinvent — check `src/components/ui/`)

### Cross-Cutting Concerns for This Stack

Assign each to ONE agent:

| Concern | Typical Owner | Details |
|---------|--------------|---------|
| Prisma schema + migrations | Infrastructure | Single source of truth for all types |
| Zod validation schemas | Infrastructure | Shared in `src/lib/validations/`, used by services and forms |
| `ActionResult<T>` type | Infrastructure | Defined once in `src/lib/`, used by all actions |
| `verifyAccess(slug)` | Infrastructure | Auth helper used in every client-scoped action |
| Multi-tenant filtering | Infrastructure | Every query must scope by `clientId` |
| Overflow CSS pattern | Components | `h-svh overflow-hidden` root, `overflow-y-auto` content |
| Suspense boundaries | Each page owner | Wrap async components in `<Suspense fallback={<Skeleton />}>` |
| shadcn/ui consistency | Components | Use existing components, don't create custom equivalents |
| Theme support | Components | All components must work in light and dark mode |
| Sidebar patterns | Page owners | Admin: collapsible shadcn Sidebar. Client: icon-only w-16 |

### Contract Quality Checklist

Before including a contract in agent prompts, verify:
- Are Prisma model names and field names exact? (camelCase fields, PascalCase models)
- Are TypeScript types explicit, not prose? (e.g., `{ success: true; data: Client[] }` not "returns list of clients")
- Are Zod schemas defined with exact field names matching Prisma?
- Are service function signatures complete with params and return types?
- Are `include` / `select` patterns specified for nested relations?
- Is `clientId` scoping explicit in every multi-tenant query?

## Step 5: Spawn All Agents in Parallel

With contracts defined, spawn all agents simultaneously. Each agent receives the full context they need to build independently from the start.

Enter **Delegate Mode** (Shift+Tab) before spawning. You should NOT implement code yourself — your role is coordination.

### Spawn Prompt Structure

```
You are the [ROLE] agent for this build.

## Project Context
- Stack: Next.js 16 + React 19 (App Router), Prisma 6 + PostgreSQL, NextAuth v5, Tailwind CSS 4 + shadcn/ui, TypeScript
- Architecture: RSC → Server Actions → Services → Prisma
- Package manager: pnpm

## Critical Patterns (MUST follow)
- Services as functions, never classes. Prisma ONLY inside services.
- Server Actions return ActionResult<T>: { success: true; data?: T } | { success: false; error: string }
- verifyAccess(slug) in all client-scoped actions
- Multi-tenant: always filter by clientId
- RSC by default, "use client" only when needed for interactivity
- Suspense + Skeleton pattern, NOT loading.tsx
- Overflow: h-svh overflow-hidden on root containers, overflow-y-auto on content

## Your Ownership
- You own: [directories/files]
- Do NOT touch: [other agents' files]

## What You're Building
[Relevant section from plan]

## Contracts

### Contract You Produce
[TypeScript types, function signatures, Prisma models this agent defines]
- Build to match this exactly
- If you need to deviate, message the lead and WAIT for approval

### Contract You Consume
[Types, functions, components this agent depends on from other agents]
- Import and use these exactly as specified — do not guess or deviate

### Cross-Cutting Concerns You Own
[List integration behaviors this agent is responsible for]

## Coordination
- Message the lead if you discover something that affects a contract
- Ask before deviating from any agreed contract
- Flag cross-cutting concerns that weren't anticipated
- Share with [other agent] when: [trigger]
- Challenge [other agent]'s work on: [integration point]

## Before Reporting Done
Run these validations and fix any failures:
1. [specific validation command]
2. [specific validation command]
Do NOT report done until all validations pass.
```

## Step 6: Facilitate Collaboration

All agents are working in parallel. Your job as lead is to keep them aligned and unblock them.

### During Implementation

- Relay messages between agents when they flag contract issues
- If an agent needs to deviate from a contract, evaluate the change, update the contract, and notify all affected agents
- Unblock agents waiting on decisions
- Track progress through the shared task list

### Pre-Completion Contract Verification

Before any agent reports "done":
- "Infrastructure: what exact function signatures did you export from each service?"
- "Pages: what exact imports are you using from services and components?"
- Compare and flag mismatches before integration testing

### Cross-Review
Each agent reviews another's work:
- Page agents review service function usability
- Component agents review page composition patterns
- Infrastructure agent reviews that all pages use verifyAccess and ActionResult correctly

## Collaboration Patterns

**Anti-pattern: Parallel spawn without contracts** (agents diverge)
```
Lead spawns all agents simultaneously without defining types
Each agent invents their own interfaces
Integration fails on type mismatches, missing fields ❌
```

**Anti-pattern: Fully sequential spawning** (defeats purpose of agent teams)
```
Lead spawns infrastructure agent → waits for types → spawns components → waits → spawns pages
Only one agent works at a time, no parallelism ❌
```

**Anti-pattern: Two agents editing prisma/schema.prisma**
```
Both agents add models to the same schema file → merge conflicts ❌
Only ONE agent owns the Prisma schema.
```

**Good pattern: Lead-authored contracts, parallel spawn**
```
Lead reads plan → defines all types/interfaces upfront → spawns all agents with contracts
All agents build simultaneously to agreed types → minimal integration mismatches ✅
```

**Good pattern: Active collaboration during parallel work**
```
Agent A: "I need an extra field 'metadata' on the Client model — messaging lead"
Lead: "Approved. Agent B, Client now has metadata: Json?. Update your service."
Agent B: "Got it, updating now"
```

## Task Management

Create a shared task list. Since contracts are defined upfront, agents can start building immediately. Only block tasks that genuinely require another agent's output (like integration testing).

```
[ ] Infrastructure: Build Prisma schema and generate client
[ ] Infrastructure: Build services layer
[ ] Components: Build shared UI components
[ ] Admin: Build admin layout, sidebar, and pages
[ ] Client: Build client layout, sidebar, and pages
[ ] All: Integration testing (blocked by all implementation tasks)
```

Track progress and facilitate communication when agents need to coordinate.

## Common Pitfalls to Prevent

1. **File conflicts**: Two agents editing the same file → Assign clear ownership. ESPECIALLY `prisma/schema.prisma`, `src/lib/utils.ts`, `src/app/layout.tsx`
2. **Lead over-implementing**: You start coding → Stay in Delegate Mode
3. **Importing before export exists**: Agent B imports from agent A's file before A has created it → Define stubs or type-only files first
4. **Duplicate shadcn components**: Agent creates a custom button when `src/components/ui/button.tsx` already exists → Include list of available UI components in prompts
5. **Missing "use client"**: Agent writes event handlers in a server component → Remind: RSC by default, add "use client" only when using hooks/handlers/browser APIs
6. **Prisma client not generated**: Agent tries to import from `@prisma/client` before `pnpm db:generate` → Infrastructure agent must generate first, or other agents use type stubs
7. **Forgotten clientId**: Query doesn't filter by clientId in multi-tenant context → Every service function for client-scoped data MUST include clientId
8. **Wrong import paths**: Next.js App Router uses `@/` alias → All imports should use `@/services/`, `@/components/`, `@/lib/`
9. **Actions without verifyAccess**: Client-scoped server action doesn't verify user has access → Security hole
10. **Overflow issues**: Missing `overflow-hidden` on container → Sidebar scroll breaks the entire page layout

## Definition of Done

The build is complete when:
1. All agents report their work is done
2. Each agent has validated their own domain
3. Integration points have been tested
4. Cross-review feedback has been addressed
5. The plan's acceptance criteria are met
6. **Lead agent has run end-to-end validation**

---

## Step 7: Validation

Validation happens at two levels: **agent-level** (each agent validates their domain) and **lead-level** (you validate the integrated system).

### Agent Validation by Role

**Infrastructure agent** validates:
- `pnpm db:generate` succeeds (Prisma client generates)
- All service files export their documented functions
- TypeScript types compile: `pnpm exec tsc --noEmit` on their files
- Zod schemas match Prisma model fields

**Components agent** validates:
- All components render without TypeScript errors
- Components accept documented props
- `"use client"` directive present where needed (hooks, handlers)
- shadcn/ui components not duplicated

**Page agents** (admin/client) validate:
- All pages have corresponding `actions.ts` with server actions
- Actions use `verifyAccess(slug)` for client-scoped routes
- Actions return `ActionResult<T>`
- Pages wrap async content in `<Suspense>`
- Layouts follow overflow pattern

When spawning agents, include their validation checklist:

```
## Before Reporting Done

Run these validations and fix any failures:
1. pnpm exec tsc --noEmit (zero TypeScript errors in your files)
2. Verify all imports resolve (no missing modules)
3. [domain-specific checks]

Do NOT report done until all validations pass.
```

### Lead Validation (End-to-End)

After ALL agents return control, run end-to-end validation yourself:

1. **Does it compile?**
   ```bash
   pnpm db:generate && pnpm typecheck
   ```

2. **Does it build?**
   ```bash
   pnpm build
   ```

3. **Does it start?**
   ```bash
   pnpm dev
   ```
   - No startup errors
   - No console errors in browser

4. **Do routes render?**
   - Navigate `/login`, `/admin`, `/c/[slug]` and verify they render
   - Check layouts, sidebars, and navigation work

5. **Are patterns followed?**
   - Spot-check that actions use `ActionResult<T>`
   - Spot-check multi-tenant queries include `clientId`
   - Verify overflow doesn't break with sidebar open/closed

If validation fails:
- Identify which agent's domain contains the bug
- Re-spawn that agent with the specific issue
- Re-run validation after fix

### Validation in the Plan

Good plans include a **Verification** section with specific commands. When reading the plan:

1. Look for a Verification / Validation section
2. If present, use those exact commands when instructing agents
3. If absent, derive validation steps from the acceptance criteria

---

## Execute

Now read the plan at `$ARGUMENTS[0]` and begin:

1. Read and understand the plan (and CLAUDE.md if it exists)
2. Determine team size (use `$ARGUMENTS[1]` if provided, otherwise decide based on plan phases)
3. Define agent roles, ownership boundaries, and validation requirements
4. Map the contract chain: Prisma models → Service signatures → Action types → Component props
5. Define all integration contracts from the plan — exact TypeScript types, function signatures, Zod schemas
6. Identify and assign cross-cutting concerns
7. Enter Delegate Mode (Shift+Tab)
8. Spawn all agents in parallel with contracts and validation checklists included in their prompts
9. Monitor agents, relay messages, mediate contract deviations
10. Run contract diff before integration — compare service exports vs action imports vs component props
11. When all agents return, run end-to-end validation yourself (pnpm db:generate → typecheck → build → dev)
12. If validation fails, re-spawn the relevant agent with the specific issue
13. Confirm the build meets the plan's requirements
