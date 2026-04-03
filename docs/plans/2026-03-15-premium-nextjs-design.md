# Premium Next.js Plugin Design

## Overview

A single orchestrator plugin for the feeling-mindful marketplace that transforms a vibe-coded Next.js 16 app into a production-grade, scalable web application — or scaffolds one from scratch. Handles infrastructure (Turborepo + Vercel), architecture (service layer + tRPC + Server Actions + multi-tenant), design system (DaisyUI 5 primitives + Tailwind UI reference patterns + Tailwind v4 + Motion + Nova assets), CMS (Content Link), monetization (Stripe/Clerk billing abstraction), email marketing (Loops/Inngest+Resend), observability (Sentry + PostHog + Vercel Analytics), and realtime/push notifications.

**Philosophy:** "There is no later. AI later is 24 hours." Optimize now, plan for now. Own your stack. Forecast debt before it's created.

Works for both new (greenfield) and existing (vibe-coded) projects.

## Plugin Structure

```
plugins/premium-nextjs/
├── .claude-plugin/
│   └── plugin.json              # Metadata, mcpServers (sequential-thinking, context7, next-devtools)
├── skills/
│   └── premium-nextjs-setup/
│       └── SKILL.md             # Master orchestrator skill
├── references/
│   ├── turborepo-config.md      # Turborepo + Vercel zero-config deployment
│   ├── service-layer-pattern.md # Shared services + tRPC + Server Actions dual-adapter
│   ├── drizzle-schema.md        # Drizzle ORM patterns, migrations, multi-tenant RLS
│   ├── premium-design-system.md # Token reference, DaisyUI primitives + Tailwind UI reference patterns, Motion animations
│   ├── billing-abstraction.md   # Provider-agnostic billing (Stripe/Clerk/custom adapters)
│   ├── observability-stack.md   # Sentry + PostHog + Vercel Analytics setup
│   ├── scaling-cost-matrix.md   # Per-tool cost projections at 1K/10K/100K/1M users
│   ├── architecture-decisions.md # Microfrontend, monolith vs micro, multi-tenant, realtime
│   ├── nova-assets.md           # Amazon Nova image/icon generation prompts + patterns
│   ├── realtime-push.md         # Realtime updates, push notifications, cache invalidation
│   ├── cms-content-link.md      # CMS setup with Vercel Content Link + draft mode
│   └── email-marketing.md       # Drip campaigns, user syncing, webhook orchestration
├── data/                        # Forked from ui-ux-pro-max (rewritten for web)
│   ├── styles.csv               # 67 UI styles (enhanced for web/Next.js)
│   ├── colors.csv               # 161 color palettes
│   ├── typography.csv           # 57 font pairings (Google Fonts)
│   ├── ux-guidelines.csv        # 99 UX rules (enhanced for web/React)
│   └── react-performance.csv    # React/Next.js performance rules
├── scripts/
│   └── design-search.py         # BM25 search engine (forked from ui-ux-pro-max)
└── setup.sh                     # Installs Python deps for BM25 engine
```

## MCPs Declared in plugin.json

| MCP | Package | Purpose |
|-----|---------|---------|
| sequential-thinking | `@modelcontextprotocol/server-sequential-thinking` | Architecture decisions, cost/debt analysis |
| context7 | `@upstash/context7-mcp` | Version-specific library docs in prompts |
| next-devtools | `next-devtools-mcp` | Live dev server errors, routes, Server Actions |
| better-icons | `better-icons` | Icon search/retrieval from 200K+ icons across 150+ sets (Iconify) |

## MCPs Referenced (user enables as needed)

| MCP | When Used |
|-----|-----------|
| Vercel MCP | Phase 1: env vars, deployment verification |
| Supabase MCP | Phase 1: if Supabase ecosystem chosen |
| Neon MCP | Phase 1: if composable ecosystem chosen |
| Firebase MCP | Phase 1: if Firebase ecosystem chosen |
| Stripe MCP | Phase 4: payment integration |
| Clerk MCP | Phase 1-4: auth + optional billing |
| Sentry MCP | Phase 5: error tracking setup |
| PostHog MCP | Phase 5: analytics, feature flags |
| Resend MCP | Phase 3.5/4: transactional + marketing email |
| Firecrawl MCP | Phase 0: research latest versions |
| Sanity MCP | Phase 1: if Sanity CMS chosen |

## Cross-Plugin Dependencies

### Required

- **marketing-skills** plugin enabled for Phase 3.5 (growth & conversion skills)
- **font-tools** plugin enabled for Phase 3 (google-font-downloader)

### Leveraged (already installed as Claude Code skills)

- `clerk-setup`, `clerk-nextjs-patterns`, `clerk-webhooks`
- `nextjs-typescript-tailwindcss-supabase`
- `sentry-setup-*` (logging, tracing, metrics, AI monitoring)
- `firebase-*` (if Firebase ecosystem chosen)

## Core Design Principles

1. **Own your stack** — Prefer in-house solutions over monthly recurring buy-in. Build on AWS/GCP when free tiers are too complex or limited.
2. **Forecast debt** — Every technology choice includes scaling cost projections, lock-in risk rating, refactor cost estimate, and exit strategy.
3. **Iterative development** — Build incrementally. Start simple, document upgrade paths. But "simple" means properly structured, not shortcuts.
4. **Multi-tenant from day one** — Even single-tenant apps use tenant-aware architecture for future productization.
5. **API-mobile parity** — Every feature accessible via web has a corresponding tRPC route for mobile consumers. Agent rules enforce this.
6. **No emojis, custom everything** — Premium iconography via Nova, custom fonts, no default icons. Stand out as unique, not vibe-coded.
7. **Realtime and push from day one** — No polling. Cache invalidation wired to event bus. Push notification hooks in place.
8. **Vercel-native** — Optimize for Vercel ecosystem, env var management, deployment, Content Link, Analytics, Speed Insights.

## Orchestrator Flow

```dot
digraph phases {
  "Phase 0: Discovery" -> "Phase 0.5: Marketing + Brainstorm";
  "Phase 0.5: Marketing + Brainstorm" -> "Phase 1: Ecosystem + Infra + CMS";
  "Phase 1: Ecosystem + Infra + CMS" -> "Phase 2: Architecture + Multi-Tenant + Events";
  "Phase 2: Architecture + Multi-Tenant + Events" -> "Phase 3: Design System + Nova Assets";
  "Phase 3: Design System + Nova Assets" -> "Phase 3.5: Growth + Email Marketing";
  "Phase 3.5: Growth + Email Marketing" -> "Phase 4: Monetization + Billing";
  "Phase 4: Monetization + Billing" -> "Phase 5: Observability + Audit";
  "Phase 5: Observability + Audit" -> "Phase 6: Launch Readiness";
}
```

### Phase 0 — Discovery & Research

**0.0 Environment setup** (always runs first):
1. Use `/find-skills` to discover and install any missing required skills:
   - `clerk-setup`, `clerk-nextjs-patterns`, `clerk-webhooks`
   - `sentry-setup-logging`, `sentry-setup-tracing`, `sentry-setup-metrics`
   - `firebase-*` (if Firebase path anticipated)
   - marketing-skills plugin, font-tools plugin (from this marketplace)
2. Verify MCP connections: sequential-thinking, context7, next-devtools, better-icons
3. Prompt user to install any missing skills/MCPs before proceeding
4. This prevents mid-session restarts that break flow and lose context

**Mode fork:** Ask upfront: "Starting fresh or upgrading an existing app?"

**Both paths:**
1. Use firecrawl + context7 to verify latest stable versions of all stack libraries
2. Validate context7 docs match latest versions; fill gaps with firecrawl scraping official docs
3. Generate version manifest: `{ "next": "16.1.6", "drizzle-orm": "0.45.1", "@clerk/nextjs": "7.0.4", ... }`

**Greenfield path:**
4. Confirm blank canvas, skip to Phase 0.5

**Existing app path:**
4. Next.js DevTools MCP scans running dev server for routes, errors, Server Actions
5. File analysis: detect router type (App vs Pages), current auth, database, styling, dependencies
6. Tech debt audit: god modules, missing error boundaries, inline styles, hardcoded env vars, polling patterns
7. Generate migration plan: what to keep, what to replace, what to extract

### Phase 0.5 — Product Marketing Context + Brainstorming + Nova Assets

**Always runs before any implementation.**

1. Invoke `product-marketing-context` skill — establish positioning, ICP, value prop, competitive landscape
2. Invoke `superpowers:brainstorming` — explore the product idea, constraints, success criteria
3. Use sequential-thinking to align product vision with technical decisions
4. Generate Nova assets early via Amazon Bedrock:
   - Logo concepts (multiple directions)
   - Hero images and illustrations
   - Brand palette visualization
   - OG/social sharing images
5. Establish premium iconography direction — custom SVG icons via Nova, premium Google Fonts, zero emojis

**Output:** Product context document + initial brand assets + design direction

### Phase 1 — Ecosystem Decision + Infrastructure + CMS

**1.1 Ecosystem-level decision** (sequential-thinking with `references/scaling-cost-matrix.md`):

| Path | Stack | Free Tier | Lock-in | Refactor Cost | Monthly at 10K users |
|------|-------|-----------|---------|---------------|---------------------|
| A) Composable | Neon+Drizzle+Clerk+Stripe+PostHog | Generous | Low | Low | ~$50-100 |
| B) Supabase | Supabase+Clerk(opt)+Stripe | Good | High | High | ~$75-150 |
| C) Firebase | Firebase Auth+Firestore+Functions | Good | Very High | Very High | ~$100-200 |

Each path includes: cost at 1K/10K/100K/1M users, data portability score, self-hosted alternative, exit strategy.

**1.2 CMS decision** (sequential-thinking with `references/cms-content-link.md`):

| CMS | Content Link | Self-Hosted | Free Tier | MCP | Best For |
|-----|-------------|-------------|-----------|-----|----------|
| Payload CMS | Yes | Yes (MIT) | Unlimited | Yes | Full ownership, lives in your app |
| Sanity | Yes (co-creator) | No | 200K API/mo, 20 users | Yes | Best managed experience |
| TinaCMS | Yes | Yes | 2 users free | No | Git-backed, markdown/MDX heavy |

Note: Content Link requires Vercel Pro or Enterprise.

**1.3 Infrastructure setup** (based on choices):

- Turborepo monorepo scaffold:
  ```
  apps/web/                    # Next.js 16 app
  packages/api/                # tRPC router + shared service layer
  packages/db/                 # Drizzle schema + migrations
  packages/ui/                 # Shared component library (DaisyUI primitives + adapted references)
  packages/billing/            # Provider-agnostic billing
  packages/email/              # React Email templates
  packages/notifications/      # Push + realtime notification service
  ```
- `vercel link` + `vercel env pull` — Vercel as env var source of truth
- Database provisioning via chosen MCP (Neon/Supabase/Firebase)
- CMS setup with Content Link + draft mode
- Verify Vercel deployment works with zero manual config

**1.4 Agent guardrails** (written to project CLAUDE.md):
- "Business logic goes in `packages/api/src/services/`. Server Actions and tRPC routes are thin wrappers."
- "Never put logic directly in a Server Action without a corresponding tRPC route for API consumers."
- "Every mutation must call `revalidateTag()` for affected cache tags."
- "Every user-facing event must emit to the event bus (Inngest) for downstream processing."
- "No emojis. Custom icons via Nova. Premium fonts only."
- "When adding a feature: update service → update tRPC route → update Server Action → update API docs."

### Phase 2 — Architecture + Multi-Tenant + Event Bus

**2.1 Multi-tenant strategy** (sequential-thinking):
- Clerk Organizations as tenant context
- Row-Level Security in Postgres (Neon/Supabase)
- Tenant middleware: every request resolves tenant, passes to service layer
- `tenant_id` on every table, RLS policies enforce isolation
- Even single-tenant apps use this pattern for future productization

**2.2 Service layer pattern** (`references/service-layer-pattern.md`):
```
packages/api/src/
├── services/           # Framework-agnostic business logic
│   ├── users.ts        # Accepts tenantId, returns typed results
│   ├── billing.ts      # Calls packages/billing adapters
│   └── content.ts      # CMS operations
├── trpc/               # tRPC router — the mobile/external API contract
│   ├── router.ts       # Root router
│   └── routes/         # Domain-specific routes
├── actions/            # Server Actions — web-only fast-path
│   └── user-actions.ts # Thin wrappers calling services
└── events/             # Event definitions for Inngest
    └── schemas.ts      # Typed event schemas (user.created, content.published, etc.)
```

**2.3 Event bus (Inngest)**:
- Every mutation emits a typed event
- Event handlers trigger: cache invalidation, realtime broadcast, push notification check, analytics tracking, email sequences
- One mutation → multiple downstream effects, decoupled

**2.4 Realtime + push notifications** (`references/realtime-push.md`):

Realtime strategy decision (sequential-thinking):

| Path | Realtime | Push (Web+Mobile) | Self-Hosted Option |
|------|----------|-------------------|-------------------|
| Supabase ecosystem | Supabase Realtime (Broadcast) | Novu (open-source) | Supabase self-host + Novu Docker |
| Composable ecosystem | Ably LiveSync (Neon partnership) | Novu (open-source) | Soketi (Pusher-compatible) + Novu Docker |
| Firebase ecosystem | Firebase Realtime DB / Firestore | FCM (built-in) | N/A (Firebase-managed) |
| Collaborative/multiplayer | PartyKit (Cloudflare Durable Objects) | OneSignal or Novu | Soketi + custom |

- Web push: `web-push` npm + Service Worker (zero vendor, MIT, free)
- Unified push: **Novu** recommended (open-source MIT, self-hostable, multi-channel: in-app + email + push + SMS + Slack)
- `packages/notifications/` with provider-agnostic interface — swap Novu for OneSignal/Knock without app changes
- SSE for lightweight one-way streaming (LLM responses, progress bars) — mind Vercel timeout limits (60s Pro)

Cache invalidation strategy (wired to event bus from day one):

| Mechanism | When to Use |
|-----------|------------|
| `"use cache"` + `cacheTag()` | Default caching for all server data fetching |
| `revalidateTag(tag)` | Server Actions, Route Handlers, webhooks — lazy invalidation |
| `updateTag(tag)` | Server Actions only — immediate read-your-own-writes |
| `revalidatePath(path)` | Invalidate everything on a page (sledgehammer, use sparingly) |
| On-demand ISR webhook | External events (CMS publish, DB write via Inngest) → Route Handler → `revalidateTag()` |

- Every Inngest event handler calls `revalidateTag()` for affected cache tags — mutations never invalidate inline
- CMS publish webhook → on-demand ISR → surgical `revalidateTag()` (not full rebuild)
- Agent rule in CLAUDE.md: "Every `'use cache'` entry MUST have a `cacheTag()`. Every mutation MUST call `revalidateTag()` for affected tags via the event bus."

**2.5 Search infrastructure** (sequential-thinking):
- Drizzle doesn't handle vector search — plan this early to avoid expensive retrofits
- pgvector in Neon: free, native Postgres extension, good for semantic/vector search
- Algolia: managed, instant search UI, typo-tolerant, expensive at scale ($1/1K searches)
- Typesense: self-hosted, open source, instant search, low cost
- Meilisearch: self-hosted, open source, great DX
- Decision based on: search complexity, budget, self-hosted preference

**2.6 Architecture decision framework** (sequential-thinking):
- Monolith vs microservice evaluation based on app complexity
- Microfrontend evaluation: team size, deploy cadence, cross-cutting concerns
- If microfrontend recommended: `microfrontends.json` + `@vercel/microfrontends`
- God module detection rules in CLAUDE.md
- Orthogonality checklist: each package has one reason to change

**2.7 API documentation:**
- tRPC panel for development
- Auto-generated OpenAPI spec from tRPC router
- API versioning strategy for mobile consumers

### Phase 3 — Premium Design System + Nova Assets

**3.1 Design system generation:**
- Run BM25 search engine against forked CSV databases with product description
- Match: UI style, color palette, font pairing, UX guidelines
- Generate DaisyUI 5 primitives and Tailwind UI-informed reference mapping from matched tokens
- Configure Tailwind CSS v4 `@theme` with matched tokens

**3.2 Premium asset generation:**
- Amazon Nova via Bedrock: app icon, hero images, illustration set, OG images
- Standard UI icons: better-icons MCP to search/recommend from 200K+ icons (Lucide, Heroicons, Phosphor — choose one consistent set per project, auto-learned preferences)
- Custom brand icons: Nova-generated SVG for unique brand-specific iconography
- No emojis, no default SF Symbols, no generic Material icons — ever
- Premium font setup: download and self-host matched Google Fonts via font-tools
- Motion (Framer Motion) animation patterns: page transitions, micro-interactions, scroll animations

**3.3 Component architecture:**
- DaisyUI semantic primitives + adapted Tailwind UI components customized with design tokens in `packages/ui/`
- Responsive patterns, dark/light mode, accessibility baseline (WCAG 2.1 AA)
- Invoke `humanizer` on any AI-generated copy

### Phase 3.5 — Growth & Conversion + Email Marketing

**3.5.1 Marketing skills** (invoke from marketing-skills plugin):
```
product-marketing-context (reference from Phase 0.5)
  → onboarding-cro
  → signup-flow-cro
  → paywall-upgrade-cro
  → pricing-strategy
  → churn-prevention
  → referral-program
  → ab-test-setup (PostHog feature flags)
  → launch-strategy
```

All copy run through `humanizer`. All visuals use Nova-generated assets.

**3.5.2 Email marketing setup:**
- Decision: Loops (managed, native Clerk integration) vs Inngest+Resend (code-owned drip sequences)
- Clerk webhook → email provider user sync (zero-code with Loops, Inngest handler with Resend)
- Drip campaign sequences: welcome series, onboarding nudges, re-engagement, dunning
- React Email templates in `packages/email/`

**3.5.3 User data syncing:**
- Clerk webhooks as the event source for user lifecycle
- Jitsu (self-hosted Segment alternative) for event routing to analytics/email/CRM — add when needed
- PostHog for product analytics event tracking

### Phase 4 — Monetization + Billing

**4.1 Billing** (`packages/billing/`):
- Provider-agnostic interface in `packages/billing/src/types.ts`
- Default adapter: **Stripe** (via Stripe MCP for setup)
- Optional adapter: **Clerk Billing** (rapid prototyping, USD-only, Beta — documented limitations)
- Optional adapter: **Custom** (self-hosted on AWS, for teams wanting zero billing vendor)
- Scaling cost analysis presented before commitment
- Subscription management, feature gating via Clerk `has()`, webhook handlers

**4.2 Transactional email:**
- Resend integration (via Resend MCP, 56+ tools)
- React Email templates: welcome, invoice, password reset, feature announcement
- Connected to Inngest event bus for reliable delivery

### Phase 5 — Observability + Audit

**5.1 Error tracking:**
- Sentry setup via `@sentry/nextjs` wizard (Sentry MCP for project config)
- `global-error.tsx` for App Router, source maps, session replay
- Invoke `sentry-setup-logging`, `sentry-setup-tracing`, `sentry-setup-metrics` skills

**5.2 Analytics:**
- PostHog: product analytics, feature flags, A/B testing, session replay (self-hostable)
- Vercel Analytics + Speed Insights v2: Core Web Vitals, resilient intake (free)

**5.3 Performance audit:**
- Lighthouse CI baseline
- Bundle analysis per Turborepo package
- Inngest dashboard for background job health
- Drizzle query logging for database performance
- Core Web Vitals targets verified

**5.4 Firebase option:**
- If Firebase ecosystem: Crashlytics + Firebase Analytics + Remote Config instead

### Phase 6 — Launch Readiness

- Security audit: env vars not leaked, CORS, rate limiting (Upstash `@upstash/ratelimit`)
- SEO: metadata, Nova-generated OG images, sitemap, robots.txt
- Accessibility: WCAG 2.1 AA baseline verified
- Performance: Core Web Vitals targets met, bundle size budgets enforced
- API documentation: OpenAPI spec published, mobile-ready, versioned
- CI/CD: GitHub Actions or Vercel-native, preview deployments per PR
- CMS: Content Link verified working, draft mode tested
- Push notifications: web push tested, mobile push infrastructure verified
- Realtime: WebSocket/SSE connections verified, cache invalidation tested
- Scaling forecast: documented cost projections for growth targets
- Launch strategy: invoke `launch-strategy` skill from marketing-skills

## Skills to Create

| Skill | Description | Source |
|-------|-------------|--------|
| `premium-nextjs-setup` | Master orchestrator — phased flow, decision trees, agent rules | New |
| `ui-ux-web` | Design system generation, BM25 search, web-specific UX rules | Fork ui-ux-pro-max |
| `nextjs-architecture` | Service layer, tRPC+Actions dual-adapter, multi-tenant patterns | New |
| `turborepo-setup` | Monorepo scaffold, Vercel zero-config deployment | New |
| `drizzle-patterns` | Schema design, migrations, RLS, multi-tenant, Neon/Supabase | New |
| `inngest-workflows` | Background jobs, drip sequences, event bus, webhook orchestration | New |
| `nova-assets` | Amazon Nova image/icon generation, brand asset pipeline | New |
| `scaling-advisor` | Cost projections, debt forecast, lock-in analysis, exit strategies | New |
| `realtime-push` | Realtime updates, push notifications, cache invalidation patterns | New |
| `cms-content-link` | CMS setup with Vercel Content Link, draft mode, content modeling | New |
| `responsive-audit` | Responsive design checking/optimization (or use existing via /find-skills) | New or found |
| `email-marketing` | Drip campaigns, Loops/Inngest+Resend, user syncing, Clerk webhooks | New |

## Technology Stack (Default — Composable Path)

| Layer | Tool | Version | Free Tier |
|-------|------|---------|-----------|
| Framework | Next.js | 16.1.6 | Yes |
| Monorepo | Turborepo | 2.8.17 | Yes |
| Database | Neon (serverless Postgres) | Managed | 100 CU-hours/mo |
| ORM | Drizzle ORM | 0.45.1 | Yes (MIT) |
| Auth | Clerk | @clerk/nextjs 7.0.4 | 10K MAU |
| API Layer | tRPC v11 + next-safe-action 8.1.8 | 11 / 8.1.8 | Yes (MIT) |
| Validation | Zod | 3.24.x | Yes (MIT) |
| Client State | Zustand | 5.0.11 | Yes (MIT) |
| URL State | nuqs | 2.7.2 | Yes (MIT) |
| Styling | Tailwind CSS | 4.2.0 | Yes (MIT) |
| Components | DaisyUI 5 primitives + Tailwind UI reference patterns | Latest stable + licensed refs | Yes |
| Animation | Motion (Framer Motion) | 12.36.0 | Yes (MIT) |
| Linting | Biome | 2.4.7 | Yes (MIT) |
| Background Jobs | Inngest | 3.52.6 | 50K exec/mo |
| Payments | Stripe | Node SDK v17 | No monthly fee |
| Error Tracking | Sentry | @sentry/nextjs 10.43.0 | 5K errors/mo |
| Analytics | PostHog | posthog-js 1.360.2 | 1M events/mo |
| Web Vitals | Vercel Analytics + Speed Insights v2 | Latest | Free |
| Transactional Email | Resend | 6.9.3 | 3K emails/mo |
| Marketing Email | Loops | Managed | 1K contacts |
| Rate Limiting | Upstash | @upstash/ratelimit 2.0.8 | Pay-per-request |
| CMS | Payload CMS (default) / Sanity / TinaCMS | Latest | Payload: unlimited |
| Image Gen | Amazon Nova via Bedrock | Latest | Pay-per-use |
| React Hooks | Rooks | 9.5.0 | Yes (MIT) |
| Server Queries | TanStack Query | 5.90.x | Yes (MIT) |
