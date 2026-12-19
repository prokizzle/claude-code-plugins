# Premium Astro Plugin Design

## Overview

A derivative orchestrator plugin adapting premium-nextjs for Astro 5's content-first, islands architecture. The orchestrator evaluates whether the project is content-heavy (lean into Astro strengths: Content Collections, zero JS, View Transitions) or app-heavy (React islands, tRPC API routes, Astro Actions) and adapts phases accordingly.

**Philosophy:** Same as premium-nextjs — "There is no later. AI later is 24 hours." Own your stack. Forecast debt.

Works for both new and existing Astro projects.

## Delta from Premium Next.js

### What stays the same (shared infrastructure)

- BM25 design search engine + CSV data (identical)
- Phase 0: Discovery & Research
- Phase 0.5: Product Marketing Context + Brainstorming + Nova Assets
- Phase 3.5: Growth & Conversion (marketing-skills)
- Phase 4: Monetization (billing abstraction)
- Phase 6: Launch Readiness
- All design requirements: no emojis, multi-tenant, owned infrastructure, scaling cost, debt forecasting
- MCPs: sequential-thinking, context7, better-icons

### What changes

| Area | Next.js | Astro |
|------|---------|-------|
| Framework | Next.js 16 (React-only) | Astro 5 (framework-agnostic islands) |
| Rendering | RSC + Server Actions + "use cache" | Static-first + server islands + client:* directives |
| API Layer | tRPC + Server Actions | tRPC + Astro Actions (Astro 5) |
| Content | CMS required | Built-in Content Collections + optional CMS |
| Monorepo | Turborepo required | Optional — single app viable, monorepo for shared packages |
| SSR | Default | Opt-in per page (output: "hybrid" or "server") |
| Cache | "use cache" + revalidateTag() | CDN headers + Vercel purgeCache() API |
| Components | All React | Astro components (static) + React islands (interactive) |
| Deployment | Vercel auto-detect | @astrojs/vercel adapter |
| View Transitions | React 19.2 | Astro built-in (native, zero JS) |

## Plugin Structure

```
plugins/premium-astro/
├── .claude-plugin/
│   └── plugin.json              # MCPs: sequential-thinking, context7, better-icons
├── skills/
│   └── premium-astro-setup/
│       └── SKILL.md             # Master orchestrator
├── references/
│   ├── astro-config.md          # NEW: integrations, adapters, output modes, Content Collections
│   ├── service-layer-pattern.md # ADAPTED: Astro Actions + tRPC dual-adapter
│   ├── drizzle-schema.md        # SHARED from premium-nextjs
│   ├── premium-design-system.md # ADAPTED: islands, View Transitions, client:* directives
│   ├── billing-abstraction.md   # SHARED from premium-nextjs
│   ├── observability-stack.md   # ADAPTED: @sentry/astro, Astro PostHog
│   ├── scaling-cost-matrix.md   # SHARED from premium-nextjs
│   ├── architecture-decisions.md # ADAPTED: content-heavy vs app-heavy decision tree
│   ├── nova-assets.md           # SHARED from premium-nextjs
│   ├── realtime-push.md         # SHARED from premium-nextjs
│   ├── cms-content-link.md      # ADAPTED: Content Collections primary, CMS optional
│   └── email-marketing.md       # SHARED from premium-nextjs
├── data/                        # SHARED (symlink to premium-nextjs/data)
├── scripts/                     # SHARED (symlink to premium-nextjs/scripts)
└── setup.sh
```

7 of 12 references shared from premium-nextjs. 5 Astro-specific rewrites. Data and scripts shared via symlinks.

## MCPs Declared

| MCP | Package | Purpose |
|-----|---------|---------|
| sequential-thinking | @modelcontextprotocol/server-sequential-thinking | Architecture decisions |
| context7 | @upstash/context7-mcp | Version-specific Astro docs |
| better-icons | better-icons | Icon search (200K+ icons) |

No next-devtools MCP (Astro has no equivalent). Use Astro CLI + context7 instead.

## Orchestrator Flow

```dot
digraph phases {
  "Phase 0: Discovery" -> "Phase 0.5: Marketing + Brainstorm";
  "Phase 0.5: Marketing + Brainstorm" -> "Phase 1: Ecosystem + Infra";
  "Phase 1: Ecosystem + Infra" -> "Phase 2: Architecture + Islands";
  "Phase 2: Architecture + Islands" -> "Phase 3: Design System + Nova Assets";
  "Phase 3: Design System + Nova Assets" -> "Phase 3.5: Growth + Email Marketing";
  "Phase 3.5: Growth + Email Marketing" -> "Phase 4: Monetization + Billing";
  "Phase 4: Monetization + Billing" -> "Phase 5: Observability + Audit";
  "Phase 5: Observability + Audit" -> "Phase 6: Launch Readiness";
}
```

### Phase 0 — Discovery & Research

Same as premium-nextjs but:
- Verify Astro CLI installed (`astro --version`)
- Use context7 for Astro 5 docs instead of Next.js DevTools MCP
- Detect Astro version, integrations, output mode in existing projects

### Phase 0.5 — Product Marketing Context + Brainstorming + Nova Assets

Identical to premium-nextjs.

### Phase 1 — Ecosystem Decision + Infrastructure

- 1.1: Same ecosystem decision (Composable/Supabase/Firebase) with scaling-cost-matrix.md
- 1.2: Content strategy decision (sequential-thinking):

| Approach | Content Source | Interactive | Best For |
|----------|--------------|-------------|----------|
| Content Collections only | Markdown/MDX in src/content/ | React islands | Docs, blogs, marketing sites |
| Content Collections + CMS | Markdown + Payload/Sanity | React islands | Sites with non-dev editors |
| Full CMS | Payload/Sanity only | Heavy React islands | App-like sites with lots of dynamic content |

- 1.3: Project structure decision:

| Structure | When | Setup |
|-----------|------|-------|
| Single Astro app | Content-heavy, small team | One directory, no monorepo overhead |
| Turborepo monorepo | App-heavy, shared packages needed | apps/web + packages/api, packages/db, etc. |

- 1.4: Astro integrations setup (references/astro-config.md):
  - @astrojs/vercel (deployment adapter)
  - @astrojs/react (island components)
  - @astrojs/tailwind (styling)
  - @astrojs/mdx (content)
  - @astrojs/sitemap (SEO)
  - output: "hybrid" (static by default, opt-in SSR per page)
- 1.5: vercel link + vercel env pull (same as Next.js)
- 1.6: CLAUDE.md agent guardrails

### Phase 2 — Architecture + Islands

- 2.1: Multi-tenant strategy — same as premium-nextjs (Drizzle + RLS + Clerk Organizations)
- 2.2: Service layer pattern (adapted):
  - Same packages/api/src/services/ pattern
  - **Astro Actions** replace Server Actions as web fast-path
  - tRPC via API routes for mobile/external API contract
  - Both wrap the same service functions
- 2.3: Islands architecture decision:
  - Static pages: Astro components (zero JS shipped)
  - Interactive widgets: React components with `client:load` or `client:visible`
  - Full app sections (dashboard): React with `client:load` + heavy interactivity
  - Rule: default to Astro component, escalate to React island only when interactivity required
- 2.4: Event bus (Inngest) — same pattern
- 2.5: Realtime + push — same infrastructure, different integration points
- 2.6: Cache invalidation:
  - Static pages: CDN cache headers, Vercel purgeCache() API for on-demand invalidation
  - SSR pages: Astro middleware for cache control
  - No "use cache" equivalent — use HTTP cache headers + stale-while-revalidate
- 2.7: Search infrastructure — same decision tree
- 2.8: View Transitions: Astro's built-in `<ViewTransitions />` component (zero JS, native browser API)

### Phase 3 — Premium Design System + Nova Assets

Same BM25 search + token generation, but:
- Component library splits: Astro components (static) + React components (interactive islands)
- View Transitions API for page transitions instead of Motion/Framer Motion
- Motion only used inside React islands for micro-interactions
- `client:load` for above-fold interactive, `client:visible` for below-fold, `client:idle` for low-priority
- Content Collections schemas for structured content types

### Phase 3.5 — Growth & Conversion + Email Marketing

Identical to premium-nextjs.

### Phase 4 — Monetization + Billing

Same billing abstraction. Astro Actions for checkout flows instead of Server Actions.

### Phase 5 — Observability + Audit

- @sentry/astro instead of @sentry/nextjs
- PostHog: same posthog-js client setup, posthog-node for server
- Vercel Analytics + Speed Insights: same integration
- Astro-specific: check island hydration performance, zero-JS budget for static pages

### Phase 6 — Launch Readiness

Same checklist. Additional Astro-specific:
- Verify static pages ship zero JS
- View Transitions working across routes
- Content Collections type-checked
- Island hydration strategies optimized (no unnecessary client:load)

## Technology Stack (Default — Composable Path)

| Layer | Tool | Version |
|-------|------|---------|
| Framework | Astro | 5.x |
| Islands | React (via @astrojs/react) | 19.x |
| Database | Neon (serverless Postgres) | Managed |
| ORM | Drizzle ORM | 0.45.1 |
| Auth | Clerk | @clerk/astro |
| API Layer | tRPC v11 + Astro Actions | 11 |
| Validation | Zod | 3.24.x |
| Client State | Zustand (in React islands) | 5.0.11 |
| Styling | Tailwind CSS | 4.2.0 |
| Components | DaisyUI 5 + Tailwind UI references (Headless UI only in React islands) | Latest stable + licensed refs |
| Animation | View Transitions (pages) + Motion (islands) | Built-in / 12.36.0 |
| Linting | Biome | 2.4.7 |
| Background Jobs | Inngest | 3.52.6 |
| Payments | Stripe | Node SDK v17 |
| Error Tracking | Sentry | @sentry/astro |
| Analytics | PostHog | posthog-js |
| Web Vitals | Vercel Analytics + Speed Insights | Latest |
| Email | Resend + Loops | Latest |
| CMS | Content Collections (default) / Payload / Sanity | Built-in |
| Image Gen | Amazon Nova via Bedrock | Latest |

## Cross-Plugin Dependencies

### Required
- **marketing-skills** plugin (Phase 3.5)
- **font-tools** plugin (Phase 3)
- **premium-nextjs** plugin (shared references and data via symlinks)

### Leveraged
- clerk-setup, clerk-webhooks
- sentry-setup-*
- firebase-* (if Firebase path)
