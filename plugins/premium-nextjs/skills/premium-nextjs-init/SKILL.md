---
name: premium-nextjs-init
description: Use when scaffolding a new Next.js project or adding missing infrastructure. Detects what's missing (Turborepo, packages, Vercel link, database, auth) and sets it up. Triggers on 'init Next.js project', 'setup Turborepo', 'scaffold web app', 'start Next.js project', 'add monorepo'
---

# Next.js Init

Scaffold missing infrastructure for a Next.js project. Detection-first: only creates what doesn't exist.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing`.

Present findings:
```
Missing infrastructure:

  infra:         ✗ No Turborepo monorepo found
  design-tokens: ✗ No UI component package
  monetization:  ✗ No billing package
  events:        ✗ No Inngest event bus

Already exists:
  architecture:  ✓ tRPC detected
  typography:    ⚠ (use /premium-nextjs-configure to fix)

Init all missing? Or pick areas.
```

## Step 2: Turborepo Scaffold

If `infra` is missing:

### 2.1 Create Monorepo Structure

From `references/turborepo-config.md`, scaffold:

```
apps/
  web/                    # Next.js 16 app (App Router)
packages/
  api/                    # tRPC routers + service layer
  db/                     # Drizzle ORM schemas + migrations
  ui/                     # Shared component library (DaisyUI 5 + Tailwind UI base)
  billing/                # Stripe payment abstraction
  email/                  # React Email templates + Resend
  notifications/          # Push + in-app notification system
```

### 2.2 Configure Turborepo

Create `turbo.json` with:
- Build pipeline: `db#generate` → `api` → `ui` → `web`
- Dev pipeline: all packages in parallel
- Lint and test tasks
- Remote caching enabled

### 2.3 Package Configuration

Each package gets:
- `package.json` with `exports` field
- `tsconfig.json` extending root config
- TypeScript strict mode
- ESLint + Prettier config

### 2.4 Verify Scaffold

```bash
pnpm install && turbo build
```

Must exit 0 before proceeding.

## Step 3: Vercel Link

If no Vercel connection detected:

```bash
vercel link
vercel env pull .env.local
```

Verify `.env.local` created with required variables. Add `.env.local` to `.gitignore` if not already present.

## Step 4: Database Package

If `packages/db` needs setup:

### 4.1 Drizzle ORM

From `references/drizzle-schema.md`:
- Install `drizzle-orm` + `drizzle-kit`
- Create base schema with `users`, `organizations`, `memberships` tables
- Configure Neon (default) or Supabase PostgreSQL connection
- Set up `drizzle.config.ts` with migration directory
- Add `db:generate`, `db:migrate`, `db:push` scripts

### 4.2 Verify

```bash
cd packages/db && pnpm db:generate
```

## Step 5: Auth Setup

If no auth detected:

- Install `@clerk/nextjs`
- Create middleware with `clerkMiddleware()`
- Add `<ClerkProvider>` to root layout
- Set up sign-in and sign-up routes
- Configure environment variables

## Step 6: UI Package Scaffold

If `packages/ui` is missing:

Create the **scaffold only** — empty token files and component re-exports. Actual design choices are made by `/premium-nextjs-create`.

- `globals.css` with Tailwind v4 `@theme` block (placeholder tokens)
- `tailwind.config.ts` with shared preset
- `cn()` utility function
- DaisyUI 5 plugin configured in Tailwind config
- Tailwind UI headless components for complex interactive patterns
- Export barrel files

## Step 7: CLAUDE.md

If no CLAUDE.md exists or build commands section is missing:

```markdown
## Build Commands
- Install dependencies: pnpm install
- Build all packages: turbo build
- Dev server: turbo dev
- Lint: turbo lint
- Test: turbo test
- Database generate: turbo db:generate
- Database migrate: cd packages/db && pnpm db:migrate

## Architecture Rules
- All business logic in packages/api services, never in route handlers
- Server Actions call service layer, never DB directly
- Components import from packages/ui, not local copies
- Environment variables: server-only in packages, NEXT_PUBLIC_ only in apps/web
```

## Step 8: Verify

Run `turbo build` to confirm everything works together. Report what was created.
