---
name: premium-astro-full
description: Use when doing a complete premium Astro transformation. Smart orchestrator that detects project state, runs research, and chains init/configure/refactor/create/growth/humanize/audit — skipping what's already done. Triggers on 'premium Astro full', 'transform my Astro app', 'full premium Astro setup', 'make my Astro site premium'
---

# Astro Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Node.js 18+ installed (`node --version`)
- Vercel CLI installed (`vercel --version`)
- nova-canvas MCP configured (for Bedrock asset generation)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)

Discover additional skills:
```
/find-skills clerk sentry responsive
```

Verify MCP connections: `thinking-graph`, `context7`, `better-icons`.

## Phase 0: App Context

Ask the user:
1. **Site name** — what's the product called?
2. **Category** — content site, SaaS, e-commerce, docs, blog?
3. **Description** — one sentence: what does it do?
4. **Goal** — new project or upgrading existing?

## Phase 0.5: Research + Product Vision

If `.premium/research/` doesn't exist with recent results:

Invoke `/premium-astro-research` with app context. This:
- Runs competitor analysis (Lighthouse scores, tech stacks, content strategy)
- Researches design patterns for the category
- Gathers pricing benchmarks
- Saves results to `.premium/research/`

Invoke `product-marketing-context` to establish positioning, audience, and brand voice.
Invoke `superpowers:brainstorming` for product vision exploration.
Use thinking-graph MCP to align product vision with technical decisions.

Generate Nova assets early (logo, hero, OG images).

If research providers are unavailable, state: "Proceeding without market research — recommendations will be generic."

## Phase 1: Full Detection

Run detection for ALL areas using `references/detection-rules.md`. Cache results to `.premium/detection/status.json`.

Present the full status matrix:
```
Project Status for {Site Name}
══════════════════════════════

  infra:              ✗ No Astro project
  output-mode:        ✗ Not configured
  content-collections:✗ No content config
  islands-hydration:  ✗ No island components
  view-transitions:   ✗ No ViewTransitions
  astro-actions:      ✗ No Actions defined
  design-tokens:      ✗ System defaults only
  typography:         ✗ System font
  copy:               ✗ No copy written
  monetization:       ✗ No billing setup
  seo:                ✗ No meta tags
  observability:      ✗ No monitoring
  security:           ✓ No issues

Plan:
  Phase 2. init       → infra, Vercel, content scaffold, token scaffold
  Phase 3. configure  → output mode, env vars, CLAUDE.md, CMS, Inngest
  Phase 4. refactor   → islands hydration, service layer, View Transitions
  Phase 5. create     → design system, component split, typography, icons, paywall
  Phase 5.5 growth    → full CRO sequence
  Phase 6. audit      → zero-JS verification, Lighthouse, SEO, launch readiness

Proceed? [yes / adjust plan]
```

## Phase 2: Init

Invoke `/premium-astro-init` for all `✗ missing` infrastructure items.

**Gate:** Verify `npm run build` succeeds before continuing.

## Phase 3: Configure

Invoke `/premium-astro-configure` for any `⚠ needs-work` configuration items.

Key decisions at this phase:
- Output mode (static / server / hybrid) — use thinking-graph
- CMS selection (Content Collections only vs headless CMS) — see `references/cms-content-link.md`
- Ecosystem choice (Composable vs Supabase vs Firebase) — see `references/scaling-cost-matrix.md` (if exists)

**Gate:** Verify build still succeeds.

## Phase 4: Refactor

Invoke `/premium-astro-refactor` for all `⚠ needs-work` code items.

Priority refactors:
- Islands hydration audit (fix over-hydration)
- Service layer extraction
- Astro Actions + tRPC cleanup
- Cache strategy
- View Transitions setup

**Gate:** User reviews refactored code. Verify build succeeds. Verify static pages ship zero JS.

## Phase 5: Create

Invoke `/premium-astro-create` for all `✗ missing` creative elements.

This is the longest phase — design system, component split, typography, icons, paywall.

Order:
1. BM25 design search for inspiration
2. Tailwind v4 + DaisyUI 5 theme + Tailwind UI headless components + Framer Motion
3. Component split (Astro static + React islands)
4. Typography (Google Fonts)
5. Icons + brand assets (Nova + better-icons)
6. Paywall (if monetized)
7. Humanize all copy

**Gate:** User reviews design choices and visual output.

## Phase 5.5: Growth

Invoke `/premium-growth` for CRO sequence.

Marketing skills in sequence:
`product-marketing-context` (from 0.5) → `onboarding-cro` → `signup-flow-cro` → `paywall-upgrade-cro` → `pricing-strategy` → `churn-prevention` → `referral-program` → `ab-test-setup` → `launch-strategy`

All copy through humanizer. All visuals Nova-generated.

Email marketing: Resend + React Email for transactional and drip campaigns.

## Phase 6: Audit + Launch Readiness

Invoke `/premium-astro-audit` for final verification.

Additional launch checks:
- **Zero-JS:** every content page ships zero JavaScript
- **Islands:** every `client:*` directive justified
- **Content Collections:** all schemas typed, validated
- **View Transitions:** working across all navigations
- **Performance:** Core Web Vitals passing (LCP < 2.5s, INP < 200ms, CLS < 0.1)
- **SEO:** sitemap, robots.txt, meta tags, OG images, structured data
- **Security:** env vars audited, CORS, rate limiting
- **Accessibility:** WCAG 2.1 AA
- **CI/CD:** preview deployments per PR, staging environment
- **CMS:** preview/draft mode verified (if applicable)
- **Launch:** invoke `launch-strategy` skill for phased rollout plan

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
