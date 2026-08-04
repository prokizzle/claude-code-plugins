# Next.js Refactor

Detect and fix code-level issues. Detection-first: only refactors what needs work.

## Step 1: Detection

Scan the project using `references/nextjs/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Also load the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run these alongside framework-specific checks. If external signal sources are available (vibe-check-mcp, Factory Droids), query them in parallel — see `premium-core/references/shared/vibe-check-integration.md` and `premium-core/references/shared/factory-integration.md`.

Present findings with specifics:
```
Refactoring opportunities:

  architecture:   ⚠ Business logic in route handlers (4 files)
    - app/api/users/route.ts — DB queries inline
    - app/api/billing/route.ts — Stripe calls inline
    - app/dashboard/page.tsx — data fetching in component
    - app/settings/actions.ts — direct DB mutations

  multi-tenant:   ⚠ No tenant scoping on queries
    - packages/db/schema.ts has no tenantId columns
    - No middleware tenant context

  design-tokens:  ⚠ 18 hardcoded Tailwind colors found
    - app/dashboard/page.tsx:23  bg-blue-500
    - components/Card.tsx:8      text-gray-700
    - ...

  copy:           ⚠ 6 AI-isms detected
    (delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode))

Refactor all? Or pick areas: [architecture, multi-tenant, design-tokens, copy]
```

## Step 2: Service Layer Extraction

If `architecture` is ⚠:

### 2.1 Evaluate Current State

Use thinking-graph MCP to plan the migration:
- How many route handlers have inline business logic?
- What server actions call DB directly?
- Are there shared queries duplicated across routes?

### 2.2 Create Service Layer

Per `references/nextjs/service-layer-pattern.md`, extract to `packages/api/src/services/`:

```
packages/api/src/
  services/
    user.service.ts        # User CRUD + business logic
    billing.service.ts     # Stripe operations
    organization.service.ts # Tenant management
    ...
  routers/
    user.router.ts         # tRPC router (thin, calls service)
    billing.router.ts
    ...
  trpc.ts                  # tRPC init + context
```

Migration per route:
1. Extract DB queries and business logic → service file
2. Create tRPC router that calls service methods
3. Simplify route handler to call service or remove if tRPC replaces it
4. Update server actions to call service layer
5. Add input validation with zod schemas on all service methods

### 2.3 tRPC Setup

If tRPC not yet configured:
- Create `packages/api/src/trpc.ts` with context (auth, db, tenant)
- Create root router combining all feature routers
- Set up `createCallerFactory` for server-side calls
- Configure React Query client in `apps/web`
- Add tRPC panel for dev environment (`trpc-panel`)

## Step 3: Multi-Tenant Refactor

If `multi-tenant` is ⚠:

### 3.1 Strategy Selection

Use thinking-graph to evaluate per `references/nextjs/architecture-decisions.md`:
- **Row-level isolation** — `tenantId` column on all tables (simplest, recommended default)
- **Schema-per-tenant** — separate Postgres schemas (stronger isolation)
- **Database-per-tenant** — full isolation (most complex)

### 3.2 Implementation

For row-level isolation (default):
1. Add `organizationId` column to all tenant-scoped tables
2. Create Drizzle middleware that injects tenant filter on all queries
3. Update tRPC context to include `organizationId` from Clerk session
4. Add RLS policies if using Supabase/Neon
5. Audit every query to ensure tenant scoping

### 3.3 Verify

Run test suite to confirm no cross-tenant data leaks.

## Step 4: Server Component Optimization

If client/server boundary is suboptimal:

1. Find `"use client"` directives on pages that could be Server Components
2. Extract interactive parts into small Client Components (islands pattern)
3. Move data fetching to Server Components
4. Replace `useEffect` data fetching with server-side patterns
5. Check for hydration mismatches (`grep -r "suppressHydrationWarning"`)

## Step 5: Design Token Refactor

If `design-tokens` is ⚠:

1. Find all hardcoded Tailwind colors: `grep -r "bg-blue\|text-red\|border-gray" --include="*.tsx"`
2. Map each to the nearest semantic token from design system
3. Replace inline: `bg-blue-500` → `bg-primary`
4. Find inline styles: `grep -r "style={{" --include="*.tsx"`
5. Convert to Tailwind classes or CSS variables
6. Verify: `packages/ui` exports all token classes

## Step 6: Copy Refactor

If `copy` is ⚠:

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) for copy. For a full anti-AI quality pass across all categories (code structure, architecture, error handling, naming, comments, etc.), invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode). See `premium-core/references/makeover.md`.

## Step 7: Verify

Run `turbo build` to ensure refactored code compiles. Run `turbo test` if tests exist. Report what was changed.
