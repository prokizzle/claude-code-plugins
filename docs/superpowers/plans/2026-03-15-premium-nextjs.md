# Premium Next.js Plugin Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a `premium-nextjs` orchestrator plugin for the feeling-mindful-plugins marketplace that transforms vibe-coded Next.js 16 apps into production-grade web applications.

**Architecture:** Single master SKILL.md orchestrator with 12 reference documents, forked BM25 design search engine from ui-ux-pro-max, and 4 declared MCPs. Follows the exact same plugin structure as premium-ios and premium-android.

**Tech Stack:** Next.js 16, Turborepo, Drizzle ORM, Neon, Clerk, tRPC v11, Tailwind CSS v4, DaisyUI 5 primitives + Tailwind UI reference patterns, Inngest, Stripe, Sentry, PostHog, Resend, Loops, Motion, Biome, Amazon Nova/Bedrock

**Design Doc:** `docs/plans/2026-03-15-premium-nextjs-design.md`

---

## Chunk 1: Plugin Scaffold and Registration

### Task 1: Create plugin directory structure

**Files:**
- Create: `plugins/premium-nextjs/.claude-plugin/plugin.json`
- Create: `plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md` (placeholder)
- Create: `plugins/premium-nextjs/references/` (empty directory)
- Create: `plugins/premium-nextjs/data/` (empty directory)
- Create: `plugins/premium-nextjs/scripts/` (empty directory)
- Create: `plugins/premium-nextjs/setup.sh`
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Create plugin.json**

```json
{
  "name": "premium-nextjs",
  "description": "Premium Next.js web app infrastructure: Turborepo, tRPC + Server Actions, multi-tenant architecture, Tailwind v4 + DaisyUI 5 primitives + Tailwind UI reference patterns, Stripe/Clerk billing, Sentry + PostHog observability, CMS with Vercel Content Link, realtime + push notifications, and AWS Bedrock asset generation",
  "version": "1.0.0",
  "author": {
    "name": "feeling-mindful",
    "url": "https://github.com/feeling-mindful"
  },
  "homepage": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "repository": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "keywords": [
    "nextjs", "premium", "turborepo", "trpc", "drizzle", "neon",
    "clerk", "stripe", "tailwind", "daisyui", "sentry", "posthog",
    "inngest", "vercel", "design-system", "multi-tenant", "bedrock"
  ],
  "license": "MIT",
  "mcpServers": {
    "sequential-thinking": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"],
      "env": {}
    },
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp"],
      "env": {}
    },
    "next-devtools": {
      "command": "npx",
      "args": ["-y", "next-devtools-mcp"],
      "env": {}
    },
    "better-icons": {
      "command": "npx",
      "args": ["-y", "better-icons"],
      "env": {}
    }
  }
}
```

Write to: `plugins/premium-nextjs/.claude-plugin/plugin.json`

- [ ] **Step 2: Create setup.sh**

```bash
#!/bin/bash
# Premium Next.js Plugin Setup
# Installs Python dependencies for BM25 design search engine

set -e

echo "Installing Python dependencies for design search..."
pip3 install --user nltk 2>/dev/null || pip install --user nltk 2>/dev/null

echo "Downloading NLTK data..."
python3 -c "import nltk; nltk.download('punkt', quiet=True); nltk.download('stopwords', quiet=True)" 2>/dev/null

echo "Premium Next.js plugin setup complete."
```

Write to: `plugins/premium-nextjs/setup.sh`

Run: `chmod +x plugins/premium-nextjs/setup.sh`

- [ ] **Step 3: Create placeholder SKILL.md**

Write a minimal placeholder to `plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md`:

```markdown
---
name: premium-nextjs-setup
description: Use when setting up a premium Next.js web app from scratch or upgrading an existing one. Triggers on 'premium Next.js setup', 'premium web app', 'make my Next.js app production-ready', 'stop looking like a vibe coded app', 'Turborepo setup', 'take my web app to the next level'
---

# Premium Next.js Setup

Placeholder — full orchestrator skill will be written in Task 3.
```

- [ ] **Step 4: Register in marketplace.json**

Add to the `plugins` array in `.claude-plugin/marketplace.json`:

```json
{
  "name": "premium-nextjs",
  "source": "./plugins/premium-nextjs",
  "description": "Premium Next.js web app: Turborepo, tRPC + Server Actions, multi-tenant, Tailwind v4 + DaisyUI 5 primitives + Tailwind UI reference patterns, Stripe/Clerk billing, Sentry + PostHog, CMS + Content Link, realtime + push, Bedrock assets",
  "version": "1.0.0",
  "category": "web",
  "keywords": ["nextjs", "premium", "turborepo", "vercel", "trpc", "tailwind", "daisyui", "design-system"]
}
```

- [ ] **Step 5: Verify plugin structure**

Run:
```bash
find plugins/premium-nextjs -type f | sort
```
Expected: plugin.json, SKILL.md, setup.sh

Run:
```bash
cat .claude-plugin/marketplace.json | jq '.plugins[].name'
```
Expected: All 9 plugins listed including "premium-nextjs"

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-nextjs/ .claude-plugin/marketplace.json
git commit -m "feat: scaffold premium-nextjs plugin with MCPs and marketplace registration"
```

---

### Task 2: Fork and rewrite ui-ux-pro-max data and BM25 engine

**Files:**
- Create: `plugins/premium-nextjs/scripts/design-search.py`
- Create: `plugins/premium-nextjs/data/styles.csv`
- Create: `plugins/premium-nextjs/data/colors.csv`
- Create: `plugins/premium-nextjs/data/typography.csv`
- Create: `plugins/premium-nextjs/data/ux-guidelines.csv`
- Create: `plugins/premium-nextjs/data/react-performance.csv`

- [ ] **Step 1: Clone ui-ux-pro-max repo to temp directory**

```bash
git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill /tmp/ui-ux-pro-max
```

- [ ] **Step 2: Copy and adapt BM25 search engine**

Copy `src/ui-ux-pro-max/scripts/core.py` to `plugins/premium-nextjs/scripts/design-search.py`.

Modifications needed:
- Update file paths to reference `../data/` relative to script location
- Remove references to design.csv, landing.csv, app-interface.csv, icons.csv (not needed for web)
- Keep: styles.csv, colors.csv, typography.csv, ux-guidelines.csv
- Add: react-performance.csv
- Remove Gemini image generation functions (replaced by Nova references)
- Update the `generate_design_system()` function to output DaisyUI 5 primitives + Tailwind UI-informed Tailwind v4 tokens instead of generic CSS

- [ ] **Step 3: Copy and curate CSV databases**

Copy from `/tmp/ui-ux-pro-max/src/ui-ux-pro-max/data/`:
- `styles.csv` → `plugins/premium-nextjs/data/styles.csv` (keep all 67 styles, they're web-applicable)
- `colors.csv` → `plugins/premium-nextjs/data/colors.csv` (keep all 161 palettes)
- `typography.csv` → `plugins/premium-nextjs/data/typography.csv` (keep all 57 pairings)
- `ux-guidelines.csv` → `plugins/premium-nextjs/data/ux-guidelines.csv` (keep all 99 rules)
- `react-performance.csv` → `plugins/premium-nextjs/data/react-performance.csv` (keep as-is)

Review each CSV: remove any mobile-only entries, add web-specific entries where applicable (e.g., Core Web Vitals rules in react-performance.csv, responsive design rules in ux-guidelines.csv).

- [ ] **Step 4: Test the BM25 engine**

```bash
cd plugins/premium-nextjs
python3 scripts/design-search.py "modern SaaS dashboard"
```

Expected: Returns matched style, color palette, font pairing, and UX guidelines.

- [ ] **Step 5: Clean up temp clone**

```bash
rm -rf /tmp/ui-ux-pro-max
```

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-nextjs/scripts/ plugins/premium-nextjs/data/
git commit -m "feat: fork ui-ux-pro-max BM25 engine and data CSVs for web context"
```

---

## Chunk 2: Reference Documents (Infrastructure + Architecture)

### Task 3: Write turborepo-config.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/turborepo-config.md`

- [ ] **Step 1: Write the reference document**

This document must contain complete, working templates for:
- `turbo.json` with pipeline config for build, dev, lint, test, type-check
- Root `package.json` with workspaces config
- `apps/web/package.json` (Next.js 16 app)
- `packages/api/package.json` (tRPC + services)
- `packages/db/package.json` (Drizzle schema)
- `packages/ui/package.json` (DaisyUI + adapted component primitives)
- `packages/billing/package.json` (billing abstraction)
- `packages/email/package.json` (React Email templates)
- `packages/notifications/package.json` (push + realtime)
- `biome.json` at root (replaces ESLint + Prettier)
- Vercel deployment verification: `vercel.json` is NOT needed — Vercel auto-detects Turborepo
- `vercel link` + `vercel env pull` workflow
- Common issues table (build fails, env vars not propagating, package resolution)

Reference the design doc's technology stack table for exact versions.

- [ ] **Step 2: Verify file is under 300 lines**

```bash
wc -l plugins/premium-nextjs/references/turborepo-config.md
```

If over 300, split into turborepo-config.md (scaffold) and turborepo-packages.md (per-package configs).

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-nextjs/references/turborepo-config.md
git commit -m "docs: add turborepo-config reference for premium-nextjs"
```

---

### Task 4: Write service-layer-pattern.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/service-layer-pattern.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Directory structure for `packages/api/src/`
- Complete example service (e.g., `users.ts`) accepting `tenantId` parameter
- Complete example tRPC route wrapping the service
- Complete example Server Action wrapping the same service
- How to ensure API-mobile parity: service → tRPC route → Server Action chain
- Zod schema definitions shared between tRPC and Server Actions
- next-safe-action setup with middleware chain (auth, rate limiting, logging)
- tRPC v11 setup with TanStack Query integration
- OpenAPI spec generation from tRPC router
- Event emission pattern: every mutation calls `inngest.send()` after service call
- CLAUDE.md agent rules template for enforcing the pattern

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/service-layer-pattern.md
git commit -m "docs: add service-layer-pattern reference for premium-nextjs"
```

---

### Task 5: Write drizzle-schema.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/drizzle-schema.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Drizzle schema definition with multi-tenant `tenant_id` column pattern
- Row-Level Security (RLS) policy examples for Neon
- Migration commands (`drizzle-kit generate`, `drizzle-kit migrate`)
- `drizzle.config.ts` for Neon serverless driver
- Example schema: users, organizations, subscriptions (with tenant isolation)
- Relationship patterns (one-to-many, many-to-many with junction tables)
- Query patterns: type-safe SELECT, INSERT, UPDATE, DELETE
- Supabase adapter variant (for Supabase ecosystem path)
- Common issues: migration conflicts, type mismatches, connection pooling

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/drizzle-schema.md
git commit -m "docs: add drizzle-schema reference for premium-nextjs"
```

---

### Task 6: Write architecture-decisions.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/architecture-decisions.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Multi-tenant architecture decision tree (RLS vs schema-per-tenant vs separate DBs)
- Search infrastructure decision tree:
  - pgvector in Neon (free, native Postgres extension, good for semantic/vector search)
  - Algolia (managed, instant search UI, typo-tolerant, expensive at scale)
  - Typesense (self-hosted, open source, instant search, low cost)
  - Meilisearch (self-hosted, open source, great DX)
  - Planning this early removes expensive retrofit debt later
- Monolith vs microservice evaluation criteria
- Microfrontend decision tree: when to use Vercel Multi-Zones
  - Team size threshold, deploy cadence, cross-cutting concerns
  - `microfrontends.json` template
  - `@vercel/microfrontends` setup
- God module detection checklist
- Orthogonality checklist: each package has one reason to change
- Package boundary rules for CLAUDE.md

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/architecture-decisions.md
git commit -m "docs: add architecture-decisions reference for premium-nextjs"
```

---

## Chunk 3: Reference Documents (Design, Assets, CMS)

### Task 7: Write premium-design-system.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/premium-design-system.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Tailwind CSS v4 `@theme` directive setup with design tokens from BM25 search
- DaisyUI 5 primitives + Tailwind UI-informed reference mapping from matched tokens
- Color token reference: primitive → semantic → component mapping
- Typography scale with Google Fonts integration
- Spacing, radius, shadow, animation token scales
- Dark/light mode token switching
- Theme presets mapped to app categories (SaaS, e-commerce, creative, enterprise)
- Iconography rules:
  - No emojis anywhere
  - Use better-icons MCP for standard UI icons (choose ONE consistent collection)
  - Use Nova for custom brand-specific icons
  - Never use generic Material or SF Symbol defaults
- "What makes it premium" checklist (as in premium-ios)
- Motion animation patterns: page transitions, scroll animations, micro-interactions
- Responsive design patterns: fluid typography, container queries, breakpoint tokens

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/premium-design-system.md
git commit -m "docs: add premium-design-system reference for premium-nextjs"
```

---

### Task 8: Write nova-assets.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/nova-assets.md`

- [ ] **Step 1: Write the reference document**

Adapt from `plugins/premium-ios/references/bedrock-assets.md` for web context:
- Prerequisites: AWS Bedrock model access, nova-canvas MCP configured
- Illustration categories: onboarding, empty states, hero sections, error states, feature headers
- Custom icon set generation: SVG export, consistent style batch
- OG image generation: 1200x630 for social sharing
- Favicon and app icon generation
- Style guide for consistency: always include theme color palette, "no text" directive
- Web-specific: responsive image generation (multiple sizes), WebP export
- Next.js Image component integration patterns
- Asset organization: `public/images/` structure

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/nova-assets.md
git commit -m "docs: add nova-assets reference for premium-nextjs"
```

---

### Task 9: Write cms-content-link.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/cms-content-link.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- CMS decision matrix (Payload CMS vs Sanity vs TinaCMS) with:
  - Content Link support status
  - Free tier limits
  - Self-hostable (yes/no)
  - MCP server availability
  - Lock-in risk rating
- Vercel Content Link setup: Content Source Maps, stega encoding, edit mode
- Draft mode setup for Next.js App Router: `draftMode()` from `next/headers`
- Vercel Toolbar integration
- Note: Content Link requires Vercel Pro or Enterprise
- Payload CMS setup (default choice for owned infrastructure):
  - Installation into `apps/web/` (lives in your Next.js app)
  - Schema definition with multi-tenant support
  - `@payloadcms/plugin-csm` for Content Source Maps
- Sanity setup (managed alternative):
  - GROQ queries in Server Components
  - `@sanity/visual-editing` for Content Link
  - Free tier: 200K API calls/mo, 20 users
- On-demand ISR webhook: CMS publish → Route Handler → `revalidateTag()`

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/cms-content-link.md
git commit -m "docs: add cms-content-link reference for premium-nextjs"
```

---

## Chunk 4: Reference Documents (Billing, Email, Observability, Realtime, Scaling)

### Task 10: Write billing-abstraction.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/billing-abstraction.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Provider-agnostic billing interface in TypeScript (`packages/billing/src/types.ts`):
  - `BillingProvider` interface with methods: createSubscription, cancelSubscription, getSubscription, listPlans, createCheckoutSession, handleWebhook
  - `Plan`, `Subscription`, `CheckoutSession` type definitions
- Stripe adapter implementation (`packages/billing/src/adapters/stripe.ts`):
  - Stripe Node SDK v17 setup
  - Embedded Checkout (stays on-domain)
  - Webhook handler for Route Handler
  - Subscription lifecycle management
- Clerk Billing adapter (`packages/billing/src/adapters/clerk.ts`):
  - `<PricingTable />` component usage
  - `has()` for feature gating
  - Limitations: USD only, Beta, no tax/VAT, no metered billing
  - Documented upgrade path to Stripe direct
- Feature gating pattern: Clerk Organizations + `has()` check in middleware + service layer
- Webhook → Inngest event bus integration

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/billing-abstraction.md
git commit -m "docs: add billing-abstraction reference for premium-nextjs"
```

---

### Task 11: Write email-marketing.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/email-marketing.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Email stack decision: Loops (managed) vs Inngest+Resend (code-owned)
- Loops setup:
  - Native Clerk integration (zero-code user sync)
  - Drip campaign templates: welcome series, onboarding nudge, re-engagement, dunning
  - Free tier: 1K contacts, 4K emails/mo
- Inngest+Resend code-owned path:
  - Inngest email sequence function example: `user.signup` → `step.sleep("3d")` → send → `step.sleep("7d")` → send
  - Resend setup with React Email templates
  - `packages/email/` structure with template components
  - Note: Inngest free tier has 7-day sleep limit
- Clerk webhooks as event source:
  - `user.created`, `user.updated`, `user.deleted` events
  - Webhook verification with Svix
  - Route Handler implementation
- React Email template examples: welcome, invoice, password reset, feature announcement
- Jitsu (self-hosted Segment alternative) — add when event routing to warehouse is needed
- PostHog event tracking integration

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/email-marketing.md
git commit -m "docs: add email-marketing reference for premium-nextjs"
```

---

### Task 12: Write observability-stack.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/observability-stack.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Sentry setup:
  - `npx @sentry/wizard@latest -i nextjs` auto-setup
  - `global-error.tsx` for App Router
  - Source maps configuration
  - Session replay setup
  - Sentry skills to invoke: `sentry-setup-logging`, `sentry-setup-tracing`, `sentry-setup-metrics`
- PostHog setup:
  - `posthog-js` client-side + `posthog-node` server-side
  - Feature flags for A/B testing (integrates with `ab-test-setup` marketing skill)
  - Session replay configuration
  - Self-hosted option documented for owned-infrastructure path
- Vercel Analytics + Speed Insights v2:
  - `@vercel/analytics` + `@vercel/speed-insights` in root layout
  - Zero-config, free for all Vercel teams
  - Core Web Vitals monitoring
- Firebase option: Crashlytics + Firebase Analytics + Remote Config
- Performance audit checklist:
  - Lighthouse CI setup
  - Bundle analysis with `@next/bundle-analyzer`
  - Drizzle query logging
  - Core Web Vitals targets (LCP < 2.5s, INP < 200ms, CLS < 0.1)

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/observability-stack.md
git commit -m "docs: add observability-stack reference for premium-nextjs"
```

---

### Task 13: Write realtime-push.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/realtime-push.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Realtime strategy decision matrix:
  - Composable: Ably LiveSync (Neon partnership) or Soketi (self-hosted, Pusher-compatible)
  - Supabase: Supabase Realtime (Broadcast preferred over Postgres Changes)
  - Firebase: Firestore/Realtime DB (built-in)
  - Collaborative: PartyKit (Cloudflare Durable Objects)
- Web push notification setup:
  - `web-push` npm + VAPID keys
  - Service Worker at `public/sw.js`
  - `PushSubscription` storage in DB
  - Server Action to send push via `webpush.sendNotification()`
- Unified push via Novu (recommended):
  - `@novu/nextjs` with `<Inbox />` component
  - Code-first workflow definitions
  - Multi-channel: in-app + email + push (APNs/FCM) + SMS
  - Self-hostable via Docker
  - `packages/notifications/` provider-agnostic interface
- Cache invalidation patterns:
  - `"use cache"` + `cacheTag()` — every cached entry gets a tag
  - `revalidateTag()` — lazy invalidation from event handlers
  - `updateTag()` — immediate read-your-own-writes in Server Actions
  - On-demand ISR: webhook Route Handler → `revalidateTag()`
  - Agent rule: "Every `'use cache'` MUST have `cacheTag()`. Every mutation MUST `revalidateTag()` via event bus."
- SSE for lightweight streaming: LLM responses, progress indicators
  - Vercel timeout limits: 10s Hobby, 60s Pro, 300s Enterprise
  - Edge Runtime as alternative (no timeout)
- Event bus integration: mutation → Inngest event → cache invalidation + realtime broadcast + push check

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/realtime-push.md
git commit -m "docs: add realtime-push reference for premium-nextjs"
```

---

### Task 14: Write scaling-cost-matrix.md reference

**Files:**
- Create: `plugins/premium-nextjs/references/scaling-cost-matrix.md`

- [ ] **Step 1: Write the reference document**

Must contain:
- Ecosystem comparison at 4 scale points (1K, 10K, 100K, 1M users):

| Tool | Free Tier Limit | 1K users/mo | 10K users/mo | 100K users/mo | 1M users/mo | Lock-in Risk | Refactor Cost |
|------|----------------|-------------|-------------- |---------------|-------------|-------------|---------------|

Fill in for: Neon, Supabase, Firebase, Clerk, Stripe, PostHog, Sentry, Inngest, Resend, Loops, Upstash, Ably, Vercel (hosting), Payload CMS, Sanity

- Per-tool exit strategy: what it takes to migrate away (weeks, data portability, API coupling)
- Lock-in risk ratings: Low / Medium / High / Very High with justification
- Self-hosted alternative for each tool and its complexity trade-off
- Total monthly cost comparison for each ecosystem path (Composable vs Supabase vs Firebase)
- Debt forecast template: for each technology decision, document:
  - Current cost
  - Projected cost at next scale milestone
  - Migration effort if we need to switch
  - What triggers the switch decision

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-nextjs/references/scaling-cost-matrix.md
git commit -m "docs: add scaling-cost-matrix reference for premium-nextjs"
```

---

## Chunk 5: Master Orchestrator SKILL.md and Validation

### Task 15: Write the master orchestrator SKILL.md

**Files:**
- Modify: `plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md`

- [ ] **Step 1: Write the complete SKILL.md**

This is the most critical file. Follow the exact pattern of `plugins/premium-ios/skills/premium-ios-setup/SKILL.md` but adapted for the Next.js web context. Structure:

```markdown
---
name: premium-nextjs-setup
description: Use when setting up a premium Next.js web app from scratch or upgrading an existing one. Triggers on 'premium Next.js setup', 'premium web app', 'make my Next.js app production-ready', 'stop looking like a vibe coded app', 'Turborepo setup', 'take my web app to the next level'
---

# Premium Next.js Setup

Master orchestrator for transforming any Next.js 16 project into a premium, production-grade web application. Walks through discovery, infrastructure, architecture, design system, growth, monetization, observability, and launch readiness.

Philosophy: "There is no later. AI later is 24 hours."

## Prerequisites

Before starting, verify:
- Node.js 18+ installed (`node --version`)
- Vercel CLI installed (`vercel --version`), or install: `npm i -g vercel`
- AWS CLI configured for Bedrock (`aws sts get-caller-identity`)
- Run `setup.sh` from this plugin if BM25 engine deps are missing
- **Marketing skills plugin enabled:** Enable `marketing-skills` from this marketplace (Phase 3.5)
- **Font tools plugin enabled:** Enable `font-tools` from this marketplace (Phase 3)

Use `/find-skills` to discover and install any missing skills:
- `clerk-setup`, `clerk-nextjs-patterns`, `clerk-webhooks`
- `sentry-setup-logging`, `sentry-setup-tracing`, `sentry-setup-metrics`
- `firebase-*` (if Firebase path anticipated)
- Responsive design checking skill

## Orchestration Flow

Follow phases in order. Use sequential-thinking MCP for all design decisions. Use context7 MCP for version-specific library documentation.

[Include full Graphviz digraph from design doc]

---

[Then write out each phase following the EXACT pattern from premium-ios SKILL.md:]

## Phase 0 — Discovery & Research
[Sections 0.0, 0.1-0.7 as specified in design doc]

## Phase 0.5 — Product Marketing Context + Brainstorming + Nova Assets
[Invoke product-marketing-context, brainstorming, Nova generation]

## Phase 1 — Ecosystem Decision + Infrastructure + CMS
[Sections 1.1-1.4 with decision tables, references to scaling-cost-matrix.md]

## Phase 2 — Architecture + Multi-Tenant + Event Bus
[Sections 2.1-2.6 with references to service-layer-pattern.md, drizzle-schema.md, etc.]

## Phase 3 — Premium Design System + Nova Assets
[Sections 3.1-3.3 with BM25 search, DaisyUI 5, Tailwind UI, better-icons, Nova, humanizer]

## Phase 3.5 — Growth & Conversion + Email Marketing
[Invoke marketing-skills sequence, email marketing setup]

## Phase 4 — Monetization + Billing
[References billing-abstraction.md, Stripe/Clerk/custom adapters]

## Phase 5 — Observability + Audit
[References observability-stack.md, Sentry/PostHog/Vercel Analytics]

## Phase 6 — Launch Readiness
[Security, SEO, accessibility, performance, API docs, CI/CD, scaling forecast]

## Quick Reference
[Technology stack table from design doc]
```

The SKILL.md should be approximately 250-300 lines, with heavy content in references/ not inline.

- [ ] **Step 2: Verify SKILL.md frontmatter is under 1024 chars**

```bash
head -3 plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md | wc -c
```

Name + description must total under 1024 characters per CLAUDE.md convention.

- [ ] **Step 3: Verify SKILL.md is under 300 lines**

```bash
wc -l plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md
```

If over 300, move content to reference docs.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md
git commit -m "feat: add master orchestrator SKILL.md for premium-nextjs"
```

---

### Task 16: End-to-end validation

**Files:**
- None created, validation only

- [ ] **Step 1: Verify all plugin files exist**

```bash
find plugins/premium-nextjs -type f | sort
```

Expected:
```
plugins/premium-nextjs/.claude-plugin/plugin.json
plugins/premium-nextjs/data/colors.csv
plugins/premium-nextjs/data/react-performance.csv
plugins/premium-nextjs/data/styles.csv
plugins/premium-nextjs/data/typography.csv
plugins/premium-nextjs/data/ux-guidelines.csv
plugins/premium-nextjs/references/architecture-decisions.md
plugins/premium-nextjs/references/billing-abstraction.md
plugins/premium-nextjs/references/cms-content-link.md
plugins/premium-nextjs/references/drizzle-schema.md
plugins/premium-nextjs/references/email-marketing.md
plugins/premium-nextjs/references/nova-assets.md
plugins/premium-nextjs/references/observability-stack.md
plugins/premium-nextjs/references/premium-design-system.md
plugins/premium-nextjs/references/realtime-push.md
plugins/premium-nextjs/references/scaling-cost-matrix.md
plugins/premium-nextjs/references/service-layer-pattern.md
plugins/premium-nextjs/references/turborepo-config.md
plugins/premium-nextjs/scripts/design-search.py
plugins/premium-nextjs/setup.sh
plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md
```

- [ ] **Step 2: Verify marketplace registration**

```bash
cat .claude-plugin/marketplace.json | jq '.plugins[] | select(.name == "premium-nextjs")'
```

Expected: Returns the premium-nextjs entry with all fields.

- [ ] **Step 3: Verify plugin.json MCPs**

```bash
cat plugins/premium-nextjs/.claude-plugin/plugin.json | jq '.mcpServers | keys'
```

Expected: `["better-icons", "context7", "next-devtools", "sequential-thinking"]`

- [ ] **Step 4: Verify SKILL.md references all reference docs**

```bash
grep -c "references/" plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md
```

Expected: At least 10 references to docs in references/ directory.

- [ ] **Step 5: Verify cross-plugin skill invocations**

```bash
grep -c "Invoke\|invoke" plugins/premium-nextjs/skills/premium-nextjs-setup/SKILL.md
```

Expected: At least 10 skill invocations (product-marketing-context, onboarding-cro, etc.)

- [ ] **Step 6: Verify BM25 engine runs**

```bash
cd plugins/premium-nextjs && python3 scripts/design-search.py "fintech dashboard" 2>&1 | head -20
```

Expected: Returns matched design tokens without errors.

- [ ] **Step 7: Final commit**

```bash
git add -A plugins/premium-nextjs/
git commit -m "feat: complete premium-nextjs plugin with all references and data"
```

---

## Summary

| Chunk | Tasks | What It Produces |
|-------|-------|-----------------|
| 1: Scaffold | Tasks 1-2 | Plugin structure, marketplace registration, BM25 engine + data |
| 2: Infra + Arch refs | Tasks 3-6 | 4 reference docs (turborepo, service-layer, drizzle, architecture) |
| 3: Design + CMS refs | Tasks 7-9 | 3 reference docs (design-system, nova-assets, cms-content-link) |
| 4: Billing + Ops refs | Tasks 10-14 | 5 reference docs (billing, email, observability, realtime, scaling) |
| 5: Orchestrator + Validation | Tasks 15-16 | Master SKILL.md, end-to-end verification |
