# Architecture Decision Frameworks

Reference document for evaluating key architectural choices in React Router v7 projects
using a Vercel-primary frontend with a flexible backend owner.

## 0. Stack Posture

- Keep Vercel as the default frontend/runtime layer.
- Choose one primary backend owner: Firebase, Supabase/Postgres, custom Postgres/services, or AWS.
- Prefer Firebase before AWS when both solve the product and Firebase is materially simpler.
- Prefer Supabase/Postgres-first stacks when relational modeling and SQL workflows dominate.
- React Router v7 uses Vite for bundling and `react-router.config.ts` for route configuration.

---

## 1. Loader vs Action Split

React Router v7 routes export `loader` (GET) and `action` (POST/PUT/DELETE) functions.
This separation maps cleanly to CQRS patterns.

### When to Use Loaders

- All data fetching for a route (reads)
- Authentication checks (redirect if unauthorized)
- Prefetching TanStack Query cache
- Returning data that the route component renders

### When to Use Actions

- Form submissions and mutations
- API webhook handlers (resource routes)
- Any operation that changes server state
- Always emit Inngest events from actions for side effects

### Resource Routes (No UI)

Routes that export only `loader` and/or `action` (no default component) serve as
API endpoints:

```typescript
// app/routes/api.health.ts -- GET-only resource route
export function loader() {
  return Response.json({ status: "ok" });
}

// app/routes/webhooks.stripe.ts -- POST-only resource route
export async function action({ request }: ActionFunctionArgs) {
  // handle webhook
  return new Response("OK", { status: 200 });
}
```

---

## 2. TanStack Query Cache vs Route Cache

React Router v7 does not have a built-in server cache like Next.js `"use cache"`.
Use TanStack Query for all caching needs.

| Strategy | When to Use |
|----------|------------|
| Loader-only (no TanStack) | Simple pages with no client-side refetching needs |
| Loader prefetch + TanStack Query | Pages that need background refetching, optimistic updates |
| TanStack Query only (client fetch) | Highly dynamic data, infinite scroll, polling |

### Recommended Default: Loader Prefetch + TanStack Query

```typescript
// app/routes/dashboard.tsx
import { dehydrate, QueryClient } from "@tanstack/react-query";
import * as dashboardService from "@repo/api/services/dashboard";

export async function loader({ request }: LoaderFunctionArgs) {
  const { tenantId } = await requireAuth(request);
  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ["dashboard", tenantId],
    queryFn: () => dashboardService.getMetrics(tenantId),
  });

  return { dehydratedState: dehydrate(queryClient) };
}
```

Client-side, wrap with `HydrationBoundary` and use `useQuery` for automatic
refetching, stale-while-revalidate, and cache invalidation.

### Cache Lifetime Configuration

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,      // 1 minute before refetch
      gcTime: 5 * 60 * 1000,     // 5 minutes before garbage collection
      refetchOnWindowFocus: true,
    },
  },
});
```

---

## 3. SSR vs CSR Strategy

React Router v7 supports both SSR (default with Vite SSR) and CSR (SPA mode).

### SSR (Default)

- Better SEO, faster FCP
- Loaders run on the server before rendering
- Deploy as Vercel Function
- Use for: marketing pages, content sites, dashboards with auth

### SPA Mode

- No server rendering, purely client-side
- Faster deploys (static files only)
- Use for: internal tools, admin panels behind auth where SEO is irrelevant

### Configuration

```typescript
// react-router.config.ts
import type { Config } from "@react-router/dev/config";

export default {
  ssr: true, // set to false for SPA mode
} satisfies Config;
```

### Hybrid Approach

Individual routes can opt out of SSR by using `clientLoader` instead of `loader`:

```typescript
// app/routes/settings.tsx
export async function clientLoader() {
  // Runs only in the browser
  const data = await fetch("/api/settings").then((r) => r.json());
  return data;
}
```

---

## 4. Vite Plugin Configuration

React Router v7 is configured via Vite plugins and `react-router.config.ts`.

### vite.config.ts

```typescript
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    reactRouter(),
    tsconfigPaths(),
  ],
});
```

### react-router.config.ts

```typescript
import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  // File-based routing is default; customize if needed:
  // appDirectory: "app",
} satisfies Config;
```

---

## 5. Multi-Tenant Architecture Decision Tree

Use thinking-graph to walk through these criteria before choosing a strategy.

### Option A: Row-Level Security (RLS in Postgres)

- Best for: most SaaS applications, startups, moderate tenant counts
- How it works: shared schema, shared tables, `tenant_id` column on every row, Postgres RLS policies enforce isolation
- Neon-native: RLS works out of the box, no extra infrastructure
- Pros: simple migrations (one schema), efficient resource usage, easy to query across tenants for admin
- Cons: noisy-neighbor risk under heavy load, requires discipline to always include tenant context
- Setup: enable RLS on tables, create policies using `current_setting('app.tenant_id')`, set tenant context per request in loader auth helpers

### Option B: Schema-per-Tenant

- Best for: regulated industries needing stronger isolation without separate databases
- Pros: strong logical isolation, per-tenant backup/restore possible
- Cons: migration complexity (must run against every schema), connection pooling harder

### Option C: Separate Databases

- Best for: enterprise customers with strict compliance (HIPAA, SOC2 with data residency)
- Pros: maximum isolation, independent scaling, per-tenant branching
- Cons: highest cost, cross-tenant queries impossible

### Decision Criteria

1. **Compliance requirements** -- if data residency or strict isolation is mandated, use separate databases
2. **Tenant count** -- if >100 tenants, schema-per-tenant becomes unwieldy; prefer RLS
3. **Team size** -- if small team, prefer RLS (least operational overhead)
4. **Default choice** -- RLS with shared schema unless a specific requirement rules it out

---

## 6. Search Infrastructure Decision Tree

Plan search early. Retrofitting search into a mature codebase creates significant debt.

### Option A: pgvector in Neon

- Best for: semantic/vector search, AI-powered search, small-to-medium datasets
- Cost: free (Neon extension, no extra service)
- Choose when: you need semantic search, budget is constrained, dataset is under 1M rows

### Option B: Algolia

- Best for: instant search UIs, e-commerce, content-heavy apps
- Choose when: search UX is a core feature, budget allows

### Option C: Typesense

- Best for: Algolia-like features without the cost
- Choose when: need instant search on a budget, comfortable with Docker

### Default: start with pgvector, add Typesense when full-text search UX becomes critical

---

## 7. God Module Detection Checklist

| Signal | Threshold | Action |
|--------|-----------|--------|
| File length | >300 lines | Split by responsibility into separate files |
| Unrelated imports | Imports from 3+ unrelated domains | Wrong abstraction boundary; extract cohesive modules |
| Multiple change reasons | Changed in PRs for different features | Violates single responsibility; split along feature lines |
| Shared mutable state | Module-level `let`/`var` accessed by multiple functions | Extract to a dedicated service or store |
| High fan-in | >10 other files import from it | Likely a "utils" dumping ground; break into focused modules |
| Mixed abstraction levels | HTTP handling + business logic + DB queries in one file | Layer into loader/service/repository |

### Common Offenders in React Router v7 Projects

- `lib/utils.ts` -- break into `lib/formatting.ts`, `lib/validation.ts`, `lib/dates.ts`
- `routes/dashboard.tsx` -- extract sub-components, move complex queries to service layer
- `routes/api.$.ts` -- use proper resource routes instead of a catch-all

---

## 8. Orthogonality Checklist for Turborepo Packages

Each package should have exactly one reason to change:

| Package | Changes when... | Should NOT change when... |
|---------|----------------|--------------------------|
| `packages/api` | Business logic or API contracts change | UI redesign, billing provider swap |
| `packages/db` | Schema changes, new tables, migrations | Business logic changes, UI changes |
| `packages/ui` | Design system updates, component API changes | Business logic, schema changes |
| `packages/billing` | Billing provider changes | Schema changes, UI changes |
| `packages/email` | Email templates or provider changes | Business logic, billing changes |
| `packages/notifications` | Notification channels added/changed | Schema changes, UI changes |

### Dependency Direction Rule

```
apps/web --> packages/api --> packages/db
  |            |
  +---> packages/ui
  +---> packages/billing --> packages/db
  +---> packages/email
  +---> packages/notifications --> packages/email
```

Dependencies flow downward. Never import from `apps/` into `packages/`. Never create circular
dependencies between packages. Use `turbo.json` pipeline dependencies to enforce build order.
