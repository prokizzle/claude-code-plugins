# Premium Web — Full Orchestrator

Takes a product idea from zero to launched web app. Guides through exploration, framework selection, design, build, marketing, and launch. Delegates to framework-specific skills once the decision is made.

## Phase 0: Idea Discovery

### 0.1 Gather Context

Ask the user:
1. **What's the idea?** — Describe your product in one sentence
2. **Who is it for?** — Target audience
3. **How does it make money?** — Free, freemium, subscription, one-time, marketplace?
4. **What exists today?** — New idea, existing codebase, redesign?

### 0.2 Brainstorm

Invoke `npx skills use Finesssee/linear-cli@brainstorming` with the idea context. Explore:
- Value proposition clarity
- Competitive positioning
- Feature prioritization (MVP scope)
- Technical constraints and opportunities

Use thinking-graph MCP to map the idea space and surface non-obvious connections.

### 0.3 Product Marketing Foundation

Invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to establish:
- Positioning statement
- Audience segments
- Brand voice and personality
- Key differentiators

Save to `.premium/research/product-context.json`.

## Phase 1: Research + Framework Decision

### 1.1 Market Research

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with the product context. This produces:
- Competitor analysis (tech stacks, Lighthouse scores, design patterns)
- Pricing benchmarks for the category
- Design inspiration from top performers
- SEO landscape analysis

Results saved to `.premium/research/`.

### 1.2 Framework Decision

This is the key decision premium-web orchestrates. Read `references/web/stack-selection-matrix.md` first, then present the framework comparison:

```
Framework Decision for {Product Name}
══════════════════════════════════════

Choose your primary framework:

┌─────────────┬──────────────────────────────────────────────────────┐
│ Next.js     │ Best for:                                            │
│             │ • SaaS apps, dashboards, admin panels                │
│             │ • Apps that benefit from App Router / RSC            │
│             │ • Products mixing public pages and app surfaces      │
│             │ • Teams that want Vercel-first full-stack ergonomics │
│             │ Stack: App Router + Vercel + chosen backend          │
├─────────────┼──────────────────────────────────────────────────────┤
│ React Router│ Best for:                                            │
│ v7          │ • App-heavy React products and internal tools        │
│             │ • Route-state-heavy flows and dashboard UX           │
│             │ • Teams that want Vite speed and loader/action flows │
│             │ • Frontends that may pair with Supabase/Firebase/AWS │
│             │ Stack: Framework Mode + TanStack Query + Vercel      │
├─────────────┼──────────────────────────────────────────────────────┤
│ Astro       │ Best for:                                            │
│             │ • Content sites, blogs, docs, marketing sites        │
│             │ • SEO-critical pages (near-zero JS by default)       │
│             │ • Hybrid sites (static marketing + app sections)     │
│             │ • E-commerce storefronts with fast page loads         │
│             │ • Sites with Content Collections                     │
│             │ Stack: Islands + Content Collections + Vercel         │
├─────────────┼──────────────────────────────────────────────────────┤
│ Both        │ Best for:                                            │
│             │ • Products with a marketing site AND a web app       │
│             │ • Astro for public pages, Next.js or React Router for │
│             │   the authenticated app surface                       │
│             │ • Shared design system, separate deployments         │
└─────────────┴──────────────────────────────────────────────────────┘

Based on your product: [recommendation with reasoning]

Which framework? [nextjs / react-router / astro / both]
```

**Decision factors** (use thinking-graph to weigh):
- Content-to-interaction ratio (high content → Astro, high interaction → Next.js or React Router)
- SEO importance (critical → Astro, moderate → Next.js, selective → React Router with prerender/SSR)
- Route-state and dashboard complexity (high → React Router + TanStack)
- Real-time/offline needs (high → React Router or Next.js paired with Firebase first, Supabase when Postgres matters)
- Auth and data ownership (choose ONE primary owner: Supabase, Firebase, AWS/custom, or external auth)
- Existing cloud/vendor gravity (Vercel frontend stays the default; choose Firebase before AWS when both satisfy the requirement)
- Build budget and team familiarity (small team → simplest profile that preserves future optionality)

If **both**: Astro for marketing/content, and Next.js or React Router for the app. Shared design tokens via `packages/ui/` in a Turborepo.

### 1.3 Stack Confirmation

After framework selection, confirm the full stack:

```
Stack for {Product Name}
════════════════════════

  Framework:   {Next.js / React Router v7 / Astro / Hybrid}
  Styling:     Tailwind v4 + DaisyUI 5 primitives + Tailwind UI reference patterns
  Animations:  Framer Motion (in React components)
  Router/Data: {App Router / React Router Framework Mode / Astro islands}
  Server State: {TanStack Query / route loaders only / mixed}
  Client State: {Zustand only where workflow state is shared / none}
  Auth:        {Firebase Auth / Supabase Auth / Clerk / custom / none}
  Data Owner:  {Firebase / Postgres+Drizzle / Supabase / AWS services / none}
  CMS:         {Sanity / Content Collections / none}
  Payments:    {Stripe / none}
  Hosting:     {Vercel / split frontend-backend / AWS only if required}
  Monitoring:  {Sentry + PostHog + Vercel Analytics / Sentry + OpenTelemetry + CloudWatch / lean baseline}
  Icons:       better-icons MCP (single collection)
  Assets:      Nova Canvas (brand illustrations, OG images)
  Integrations: {Resend / Upstash / Neon / marketplace tools only if they are the simplest efficient option}

Proceed with this stack? [yes / adjust]
```

Rules:
- Choose one primary system of record for auth/data/storage.
- Prefer TanStack Query for server state in React Router and client-heavy app surfaces.
- Use Zustand only for shared client workflow/UI state, never as the source of truth for server data.
- Default to Vercel for the frontend unless compliance/network constraints force AWS hosting.
- Prefer the simplest efficient backend pairing with Vercel; don't force a Vercel-only solution if Firebase, Supabase, or AWS is cleaner.
- Prefer Firebase before AWS when both solve the problem and there is no strong relational/compliance reason to choose otherwise.
- If the user explicitly wants a TanStack-centered platform or asks about TanStack Start, invoke `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before the implementation phases so the framework choice stays deliberate.

## Phase 2: Design Direction

### 2.1 Visual Identity

Use `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (design mode) (reads `references/web/design.md`) to establish:
- Color palette (light + dark mode) via BM25 design search
- Typography selection (Google Fonts via `google-font-downloader`)
- Border radius philosophy
- Shadow/elevation system
- Design tokens in Tailwind v4 `@theme`

This phase also records the design handoff artifacts in `.premium/design/` for the framework-specific create workflow.

### 2.2 Component Selection

Based on what the product needs, identify Tailwind UI component categories:

**Marketing pages needed?** → Plan Tailwind UI "Marketing" sections
- Heroes, headers, footers, pricing, testimonials, CTAs, FAQ, about, contact

**App UI needed?** → Plan Tailwind UI "Application UI" sections
- Sidebar, navbar, tables, forms, modals, command palette, settings

**E-commerce needed?** → Plan Tailwind UI "Ecommerce" sections
- Product pages, cart, checkout, category filters, store navigation

Present the component plan:
```
Component Plan for {Product Name}
══════════════════════════════════

Marketing:
  ✓ Header — with-full-width-flyout-menu
  ✓ Hero — split-with-image
  ✓ Features — centered-2x2-grid
  ✓ Pricing — three-tiers-with-toggle
  ✓ Testimonials — grid
  ✓ Footer — 4-column-with-newsletter
  ✓ CTA — simple-centered

App UI:
  ✓ Sidebar — brand-dark
  ✓ Navbar — with-search
  ✓ Tables — full-width-with-avatars
  ✓ Forms — labels-on-left
  ✓ Command Palette — with-icons

Approve component selections? [yes / customize]
```

### 2.3 Brand Assets

Generate early with Nova Canvas MCP:
- Logo / wordmark (using color palette)
- Hero illustration
- OG images for social sharing
- Error/empty state illustrations

Establish icon direction with better-icons MCP — pick ONE collection.

## Phase 3: Build

### 3.1 Infrastructure

Delegate to the chosen framework's init:
- **Next.js:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (init mode)
- **React Router:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (init mode)
- **Astro:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (init mode)
- **Both:** invoke the app framework init first (Next.js or React Router), then astro init as a separate package if needed

**Gate:** Verify build succeeds.

### 3.2 Configure

Delegate to the chosen framework's configure:
- **Next.js:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (configure mode)
- **React Router:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (configure mode)
- **Astro:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (configure mode)

**Gate:** Verify build still succeeds.

### 3.3 Create (Design System + Components)

Delegate to the chosen framework's create:
- **Next.js:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (create mode)
- **React Router:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (create mode)
- **Astro:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (create mode)

The create workflow now uses Tailwind UI references (integrated in last update). It will:
1. Read the selected reference components, from the user's own Tailwind UI license if they have one
2. Apply project `@theme` design tokens
3. Layer DaisyUI 5 semantic classes
4. Add Framer Motion animations
5. Adapt to framework (next/image, next/link for Next.js; className→class, islands for Astro)

**Gate:** User reviews recorded design decisions and visual output.

### 3.4 Refactor

If upgrading an existing project:
- **Next.js:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (refactor mode)
- **React Router:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (refactor mode)
- **Astro:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (refactor mode)

**Gate:** Verify build succeeds. User reviews refactored code.

### 3.5 API Services

If the product needs backend services:
- First confirm the primary backend path: **Firebase / Supabase / AWS / custom**.
- Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (full mode) for brainstorm + chain
- Or invoke specific services: `npx skills use feeling-mindful/feeling-mindful-plugins@api` (notifications mode), `npx skills use feeling-mindful/feeling-mindful-plugins@api` (auth mode), etc.

## Phase 4: Marketing + Growth

### 4.1 Copy

Write all marketing copy using product-marketing-context as foundation:
- Homepage hero copy
- Feature descriptions
- Pricing page copy
- CTA copy
- Error messages and empty states

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available.

### 4.2 CRO Sequence

Default to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) after product direction is stable so the full `marketing-skills` surface is considered.

At minimum, ensure the growth pass considers the relevant categories for the product:
- **Foundation + copy:** `npx skills use coreyhaines31/marketingskills@product-marketing-context`, `npx skills use coreyhaines31/marketingskills@copywriting`, `npx skills use coreyhaines31/marketingskills@copy-editing`, `npx skills use blader/humanizer@humanizer`, `npx skills use coreyhaines31/marketingskills@marketing-psychology`
- **Conversion core:** `npx skills use coreyhaines31/marketingskills@page-cro`, `npx skills use coreyhaines31/marketingskills@form-cro`, `npx skills use coreyhaines31/marketingskills@signup-flow-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@popup-cro`, `npx skills use coreyhaines31/marketingskills@pricing-strategy`
- **Measurement:** `npx skills use coreyhaines31/marketingskills@analytics-tracking`, `npx skills use coreyhaines31/marketingskills@ab-test-setup`
- **Retention + loops:** `npx skills use coreyhaines31/marketingskills@churn-prevention`, `npx skills use coreyhaines31/marketingskills@referral-program`
- **SEO + discovery:** `npx skills use coreyhaines31/marketingskills@content-strategy`, `npx skills use coreyhaines31/marketingskills@seo-audit`, `npx skills use coreyhaines31/marketingskills@ai-seo`, `npx skills use coreyhaines31/marketingskills@site-architecture`, `npx skills use coreyhaines31/marketingskills@schema-markup`, `npx skills use coreyhaines31/marketingskills@programmatic-seo`, `npx skills use coreyhaines31/marketingskills@competitor-alternatives`
- **Distribution + revenue ops:** `npx skills use coreyhaines31/marketingskills@email-sequence`, `npx skills use coreyhaines31/marketingskills@lead-magnets`, `npx skills use coreyhaines31/marketingskills@paid-ads`, `npx skills use coreyhaines31/marketingskills@ad-creative`, `npx skills use coreyhaines31/marketingskills@social-content`, `npx skills use coreyhaines31/marketingskills@cold-email`, `npx skills use coreyhaines31/marketingskills@free-tool-strategy`, `npx skills use coreyhaines31/marketingskills@marketing-ideas`, `npx skills use coreyhaines31/marketingskills@sales-enablement`, `npx skills use coreyhaines31/marketingskills@revops`

### 4.3 Email Marketing

Set up Resend + React Email for:
- Welcome sequence
- Onboarding drip
- Re-engagement
- Transactional notifications

### 4.4 Launch Strategy

Invoke the `npx skills use coreyhaines31/marketingskills@launch-strategy` for phased rollout plan:
- Pre-launch (waitlist, beta)
- Launch day (Product Hunt, social, email blast)
- Post-launch (iteration, growth loops)

## Phase 5: Quality + Launch Readiness

### 5.1 Observability

Set up monitoring:
- Sentry for error tracking everywhere
- PostHog for product analytics and feature flags where product analytics matter
- Vercel Analytics + Speed Insights when on Vercel
- OpenTelemetry + CloudWatch/X-Ray when AWS is the operational center of gravity

### 5.2 Final Audit

Invoke the chosen framework's audit:
- **Next.js:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (audit mode)
- **React Router:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (audit mode)
- **Astro:** invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (audit mode)

### 5.3 Launch Checklist

```
Launch Readiness for {Product Name}
════════════════════════════════════

  Performance:    □ Core Web Vitals passing (LCP < 2.5s, INP < 200ms, CLS < 0.1)
  SEO:            □ Metadata, OG images, sitemap.xml, robots.txt, structured data
  Security:       □ Env vars audited, CORS, rate limiting, CSP headers
  Accessibility:  □ WCAG 2.1 AA compliance
  Monitoring:     □ Sentry + PostHog configured
  CI/CD:          □ Preview deployments per PR, staging environment
  Copy:           □ All copy humanized, no AI-isms
  Assets:         □ Custom icons, illustrations, OG images
  Legal:          □ Privacy policy, terms of service
  Marketing:      □ Launch strategy defined, channels prepared

All checks passing? Ship it.
```

Present final report with:
- What was built in this session
- Architecture decisions and reasoning
- Areas needing future attention
- Quality scores per area
- Competitive comparison (if research available)

## Resume Capability

If the user stops mid-flow and returns later:
- Phase 0-1 context is in `.premium/research/`
- Phase 2+ state is detected from the actual project files
- Already-completed items show as done and are skipped
- The orchestrator resumes from where things stand
