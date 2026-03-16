---
name: full
description: Use when doing a complete premium Next.js transformation. Smart orchestrator that detects project state, runs research, and chains init/configure/refactor/create/growth/humanize/audit — skipping what's already done. Includes discovery, observability, and launch readiness. Triggers on 'premium Next.js full', 'transform my web app', 'full premium setup', 'make my Next.js app premium'
---

# Next.js Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval. Next.js has Phases 0-6 covering discovery through launch readiness.

## Prerequisites

Before starting, verify:
- Node.js 18+ installed (`node --version`)
- Vercel CLI installed (`vercel --version`)
- pnpm installed (`pnpm --version`)
- nova-canvas MCP configured (for Bedrock asset generation)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)

Verify MCP connections: `sequential-thinking`, `context7`, `next-devtools`, `better-icons`.

## Phase 0: App Context + Discovery

Ask the user:
1. **Product name** — what's the product called?
2. **Category** — SaaS, marketplace, content platform, e-commerce, developer tool?
3. **Description** — one sentence: what does it do?
4. **Goal** — new project or upgrading existing?

Run `/find-skills` to discover available skills. Verify all MCP connections.

### Mode Fork
- **New project:** full scaffold from Phase 1
- **Existing project:** audit first, then fix gaps

### Version Verification
Use firecrawl + context7 MCPs to verify latest stable versions. Generate version manifest.

### Existing Project Scan (upgrade mode only)
Run Next.js DevTools MCP scan. Produce tech debt audit using sequential-thinking.

## Phase 0.5: Product Vision + Nova Assets

Invoke `product-marketing-context` to establish positioning, audience, and brand voice.
Invoke `superpowers:brainstorming` for product vision exploration.
Use sequential-thinking MCP to align product vision with technical decisions.

Generate Nova assets early (logo, hero image, OG images) — see `references/nova-assets.md`.
Establish iconography direction: better-icons MCP for standard UI icons, Nova for custom brand artwork.

## Phase 1: Research

If `.premium/research/` doesn't exist with recent results:

Invoke `/premium-nextjs:research` with app context. This:
- Runs competitor analysis with web-specific augmentation
- Researches design patterns for the category
- Gathers pricing benchmarks
- Verifies latest framework versions
- Saves results to `.premium/research/`

If research providers are unavailable: "Proceeding without market research — recommendations will be generic."

## Phase 2: Full Detection + Plan

Run detection for ALL areas using `references/detection-rules.md`. Cache results to `.premium/detection/status.json`.

Present the full status matrix:
```
Project Status for {Product Name}
══════════════════════════════════

  infra:         ✗ No Turborepo monorepo
  architecture:  ⚠ Logic in route handlers
  multi-tenant:  ✗ No tenant scoping
  design-tokens: ✗ Default shadcn/ui only
  typography:    ✗ System font
  animations:    ✗ No premium animations
  icons:         ⚠ Mixing icon libraries
  copy:          ⚠ 10 AI-isms detected
  monetization:  ✗ No billing setup
  observability: ✗ No error tracking
  security:      ⚠ No rate limiting
  seo:           ✗ No metadata API
  cms:           ✗ No CMS integration
  events:        ✗ No event bus

Plan:
  Phase 2: init       → infra, packages, auth, UI scaffold
  Phase 3: configure  → Vercel env, middleware, CMS, Inngest, headers
  Phase 3: refactor   → service layer, tRPC, multi-tenant, Server Components
  Phase 4: create     → design system, animations, typography, icons, pricing
  Phase 4: growth     → full CRO sequence + email marketing
  Phase 5: observability → Sentry, PostHog, Vercel Analytics
  Phase 6: launch     → security, SEO, accessibility, performance, audit

Proceed? [yes / adjust plan]
```

## Phase 2: Init

Invoke `/premium-nextjs:init` for all `✗ missing` infrastructure items.

**Gate:** Verify `turbo build` succeeds before continuing.

## Phase 3: Configure + Refactor

Invoke `/premium-nextjs:configure` for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

Invoke `/premium-nextjs:refactor` for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Phase 4: Create + Growth

Invoke `/premium-nextjs:create` for all `✗ missing` creative elements.

This is the longest phase — design system, animations, typography, icons, pricing page.

**Gate:** User reviews design choices and visual output.

Invoke `/premium-core:growth` for CRO sequence.
Skips any marketing-skills steps already completed. Uses research data for personalization.

All copy through humanizer. All visuals Nova-generated.

Email marketing setup: Resend + React Email for transactional and drip campaigns. See `references/email-marketing.md`.

## Phase 5: Observability

Set up monitoring stack per `references/observability-stack.md`:

Invoke: `sentry-setup-logging`, `sentry-setup-tracing`, `sentry-setup-metrics`.

Additional observability:
- PostHog for product analytics and feature flags
- Vercel Analytics + Speed Insights
- Performance audit: bundle analysis with `@next/bundle-analyzer`
- Lighthouse CI in GitHub Actions

## Phase 6: Launch Readiness

Final checklist before shipping:
- **Security:** env vars audited, CORS configured, rate limiting via Upstash, CSP headers
- **SEO:** metadata API, dynamic OG images, sitemap.xml, robots.txt, structured data
- **Accessibility:** WCAG 2.1 AA compliance verified
- **Performance:** Core Web Vitals passing (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- **API:** tRPC panel accessible in dev, OpenAPI spec if public API
- **CI/CD:** preview deployments per PR, staging environment configured
- **CMS:** Content Link + draft mode verified
- **Realtime:** cache invalidation and live updates verified (if applicable)
- **Launch:** invoke `launch-strategy` skill for phased rollout plan

Invoke `/premium-nextjs:audit` for final verification.

Present final report with:
- What was done in this session
- Areas still needing attention (if any)
- Quality scores per area
- Competitive comparison (if research available)

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
