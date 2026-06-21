# Next.js Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval. Next.js has Phases 0-6 covering discovery through launch readiness.

## Prerequisites

Before starting, verify:
- Node.js 18+ installed (`node --version`)
- Vercel CLI installed (`vercel --version`)
- pnpm installed (`pnpm --version`)
- Bedrock Image MCP configured (for Bedrock asset generation)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)

Verify MCP connections: `thinking-graph`, `context7`, `next-devtools`, `better-icons`.

## Default Stack Posture

- Default frontend hosting/runtime: Vercel
- Choose one primary backend owner: Firebase, Supabase/Postgres, custom Postgres/services, or AWS
- Prefer Firebase before AWS when both solve the product and Firebase is materially simpler
- Prefer Supabase/Postgres-first stacks when relational modeling and SQL workflows are central
- Prefer the simplest efficient architecture over a Vercel-only design
- If the team explicitly wants a TanStack-first platform, run `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before Phase 2 so the framework choice stays deliberate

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
Use parallel-cli (`parallel-cli extract <url>` / `parallel-cli search`) + context7 to verify latest stable versions. Generate version manifest.

> **Prerequisite:** parallel-cli must be installed and authenticated.
> Install: `npm i -g parallel-cli` (or `pipx install parallel-cli`). Auth: run `parallel-cli login`
> (device OAuth) or set `PARALLEL_API_KEY`. Verify with `parallel-cli auth`.

### Existing Project Scan (upgrade mode only)
Run Next.js DevTools MCP scan. Produce tech debt audit using thinking-graph.

## Phase 0.5: Product Vision + Nova Assets

Invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to establish positioning, audience, and brand voice.
Invoke `npx skills use Finesssee/linear-cli@brainstorming` for product vision exploration.
Use thinking-graph MCP to align product vision with technical decisions.

Generate Nova assets early (logo, hero image, OG images) — see `references/nextjs/nova-assets.md`.
Establish iconography direction: better-icons MCP for standard UI icons, Nova for custom brand artwork.

## Phase 1: Research

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (research mode) with app context. This:
- Runs competitor analysis with web-specific augmentation
- Researches design patterns for the category
- Gathers pricing benchmarks
- Verifies latest framework versions
- Saves results to `.premium/research/`

If research providers are unavailable: "Proceeding without market research — recommendations will be generic."

## Phase 2: Full Detection + Plan

Run detection for ALL areas using `references/nextjs/detection-rules.md`. Cache results to `.premium/detection/status.json`.

Present the full status matrix:
```
Project Status for {Product Name}
══════════════════════════════════

  infra:         ✗ No Turborepo monorepo
  architecture:  ⚠ Logic in route handlers
  multi-tenant:  ✗ No tenant scoping
  design-tokens: ✗ Default DaisyUI 5 only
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

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `turbo build` succeeds before continuing.

## Phase 3: Configure + Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (configure mode) for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Phase 4: Create + Growth

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (create mode) for all `✗ missing` creative elements.

This is the longest phase — design system, animations, typography, icons, pricing page.

**Gate:** User reviews recorded design decisions and visual output.

Default to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) once the product direction, pricing posture, and design system are stable.

For Next.js products, make sure the growth pass considers the full relevant `marketing-skills` surface:
- **Foundation + copy:** `npx skills use coreyhaines31/marketingskills@product-marketing-context`, `npx skills use coreyhaines31/marketingskills@copywriting`, `npx skills use coreyhaines31/marketingskills@copy-editing`, `npx skills use blader/humanizer@humanizer`, `npx skills use coreyhaines31/marketingskills@marketing-psychology`
- **Conversion core:** `npx skills use coreyhaines31/marketingskills@page-cro`, `npx skills use coreyhaines31/marketingskills@form-cro`, `npx skills use coreyhaines31/marketingskills@signup-flow-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@popup-cro`, `npx skills use coreyhaines31/marketingskills@pricing-strategy`
- **Measurement:** `npx skills use coreyhaines31/marketingskills@analytics-tracking`, `npx skills use coreyhaines31/marketingskills@ab-test-setup`
- **Retention + loops:** `npx skills use coreyhaines31/marketingskills@churn-prevention`, `npx skills use coreyhaines31/marketingskills@referral-program`
- **SEO + discovery:** `npx skills use coreyhaines31/marketingskills@content-strategy`, `npx skills use coreyhaines31/marketingskills@seo-audit`, `npx skills use coreyhaines31/marketingskills@ai-seo`, `npx skills use coreyhaines31/marketingskills@site-architecture`, `npx skills use coreyhaines31/marketingskills@schema-markup`, `npx skills use coreyhaines31/marketingskills@programmatic-seo`, `npx skills use coreyhaines31/marketingskills@competitor-alternatives`
- **Distribution + revenue ops:** `npx skills use coreyhaines31/marketingskills@email-sequence`, `npx skills use coreyhaines31/marketingskills@lead-magnets`, `npx skills use coreyhaines31/marketingskills@paid-ads`, `npx skills use coreyhaines31/marketingskills@ad-creative`, `npx skills use coreyhaines31/marketingskills@social-content`, `npx skills use coreyhaines31/marketingskills@cold-email`, `npx skills use coreyhaines31/marketingskills@free-tool-strategy`, `npx skills use coreyhaines31/marketingskills@marketing-ideas`, `npx skills use coreyhaines31/marketingskills@sales-enablement`, `npx skills use coreyhaines31/marketingskills@revops`, `npx skills use coreyhaines31/marketingskills@launch-strategy`

Skips any already-completed marketing steps. Uses research data for personalization.

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available. All visuals Nova-generated.

Email marketing setup: Resend + React Email for transactional and drip campaigns. See `references/nextjs/email-marketing.md`.

## Phase 5: Observability

Set up monitoring stack per `references/shared/observability.md`:

Prefer installed Sentry CLI or MCP workflows for org/project discovery, auth verification, and release wiring. If the needed automation surface is missing, use `/find-skills` before falling back to manual setup.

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
- **Launch:** invoke the `npx skills use coreyhaines31/marketingskills@launch-strategy` for phased rollout plan

Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (audit mode) for final verification.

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
