# Astro Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Node.js 18+ installed (`node --version`)
- Vercel CLI installed (`vercel --version`)
- Bedrock Image MCP configured (for Bedrock asset generation)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)

Discover additional skills:
```
/find-skills clerk sentry responsive
```

Verify MCP connections: `thinking-graph`, `context7`, `better-icons`.

## Default Stack Posture

- Default frontend hosting/runtime: Vercel
- Keep Astro focused on content-led or hybrid surfaces; split out app-heavy authenticated areas when over-hydration would otherwise dominate
- Choose one primary backend owner behind Astro: Firebase, Supabase/Postgres, custom services, or AWS
- Prefer Firebase before AWS when both solve the product and Firebase is materially simpler
- Prefer Supabase/Postgres-first stacks when relational modeling or dashboard-heavy data shapes dominate
- If the team explicitly wants a TanStack-first platform, run `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before committing Astro as the only app architecture

## Phase 0: App Context

Ask the user:
1. **Site name** — what's the product called?
2. **Category** — content site, SaaS, e-commerce, docs, blog?
3. **Description** — one sentence: what does it do?
4. **Goal** — new project or upgrading existing?

## Phase 0.5: Research + Product Vision

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (research mode) with app context. This:
- Runs competitor analysis (Lighthouse scores, tech stacks, content strategy)
- Researches design patterns for the category
- Gathers pricing benchmarks
- Saves results to `.premium/research/`

Invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to establish positioning, audience, and brand voice.
Invoke `npx skills use Finesssee/linear-cli@brainstorming` for product vision exploration.
Use thinking-graph MCP to align product vision with technical decisions.

Generate Nova assets early (logo, hero, OG images).

If research providers are unavailable, state: "Proceeding without market research — recommendations will be generic."

## Phase 1: Full Detection

Run detection for ALL areas using `references/astro/detection-rules.md`. Cache results to `.premium/detection/status.json`.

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

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `npm run build` succeeds before continuing.

## Phase 3: Configure

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (configure mode) for any `⚠ needs-work` configuration items.

Key decisions at this phase:
- Output mode (static / server / hybrid) — use thinking-graph
- CMS selection (Content Collections only vs headless CMS) — see `references/astro/cms-content-link.md`
- Ecosystem choice (Composable vs Supabase vs Firebase) — see `references/astro/scaling-cost-matrix.md` (if exists)

**Gate:** Verify build still succeeds.

## Phase 4: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (refactor mode) for all `⚠ needs-work` code items.

Priority refactors:
- Islands hydration audit (fix over-hydration)
- Service layer extraction
- Astro Actions + tRPC cleanup
- Cache strategy
- View Transitions setup

**Gate:** User reviews refactored code. Verify build succeeds. Verify static pages ship zero JS.

## Phase 5: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (create mode) for all `✗ missing` creative elements.

This is the longest phase — design system, component split, typography, icons, paywall.

Order:
1. BM25 design search for inspiration
2. Tailwind v4 + DaisyUI 5 theme + Tailwind UI headless components + Framer Motion
3. Component split (Astro static + React islands)
4. Typography (Google Fonts)
5. Icons + brand assets (Nova + better-icons)
6. Paywall (if monetized)
7. Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available.

**Gate:** User reviews recorded design decisions and visual output.

## Phase 5.5: Growth

Run the relevant marketing skills directly for CRO sequence.

Default to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) once the content/app split and product direction are stable.

For Astro products, make sure the growth pass considers the full relevant `marketing-skills` surface:
- **Foundation + copy:** `npx skills use coreyhaines31/marketingskills@product-marketing-context`, `npx skills use coreyhaines31/marketingskills@copywriting`, `npx skills use coreyhaines31/marketingskills@copy-editing`, `npx skills use blader/humanizer@humanizer`, `npx skills use coreyhaines31/marketingskills@marketing-psychology`
- **Conversion core:** `npx skills use coreyhaines31/marketingskills@page-cro`, `npx skills use coreyhaines31/marketingskills@form-cro`, `npx skills use coreyhaines31/marketingskills@signup-flow-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@popup-cro`, `npx skills use coreyhaines31/marketingskills@pricing-strategy`
- **Measurement:** `npx skills use coreyhaines31/marketingskills@analytics-tracking`, `npx skills use coreyhaines31/marketingskills@ab-test-setup`
- **Retention + loops:** `npx skills use coreyhaines31/marketingskills@churn-prevention`, `npx skills use coreyhaines31/marketingskills@referral-program`
- **SEO + discovery:** `npx skills use coreyhaines31/marketingskills@content-strategy`, `npx skills use coreyhaines31/marketingskills@seo-audit`, `npx skills use coreyhaines31/marketingskills@ai-seo`, `npx skills use coreyhaines31/marketingskills@site-architecture`, `npx skills use coreyhaines31/marketingskills@schema-markup`, `npx skills use coreyhaines31/marketingskills@programmatic-seo`, `npx skills use coreyhaines31/marketingskills@competitor-alternatives`
- **Distribution + revenue ops:** `npx skills use coreyhaines31/marketingskills@email-sequence`, `npx skills use coreyhaines31/marketingskills@lead-magnets`, `npx skills use coreyhaines31/marketingskills@paid-ads`, `npx skills use coreyhaines31/marketingskills@ad-creative`, `npx skills use coreyhaines31/marketingskills@social-content`, `npx skills use coreyhaines31/marketingskills@cold-email`, `npx skills use coreyhaines31/marketingskills@free-tool-strategy`, `npx skills use coreyhaines31/marketingskills@marketing-ideas`, `npx skills use coreyhaines31/marketingskills@sales-enablement`, `npx skills use coreyhaines31/marketingskills@revops`, `npx skills use coreyhaines31/marketingskills@launch-strategy`

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available. All visuals Nova-generated.

Email marketing: Resend + React Email for transactional and drip campaigns.

## Phase 6: Audit + Launch Readiness

Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (audit mode) for final verification.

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
- **Launch:** invoke the `npx skills use coreyhaines31/marketingskills@launch-strategy` for phased rollout plan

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
