# Full-Stack Orchestrator

Cross-plugin orchestrator for building complete full-stack products. Chains web, mobile, and API plugins in the correct order.

## Step 1: Determine Project Scope

Present the interactive menu:

> What kind of full-stack project?
>
> 1. Web + API — Next.js or Astro frontend with a backend API
> 2. Mobile + API — iOS and/or Android app with a backend API
> 3. Full stack — Web + Mobile + API (everything)
>
> Enter a number or describe your project.

If the user describes their project, infer the appropriate option.

## Step 2: Run Research First

Before scaffolding anything, run market research to personalize all downstream skills:

Tell the user: "First, let's research your market. This personalizes every skill that follows."

Invoke `research` (reads `references/research.md`) to gather competitor data, pricing benchmarks, and design patterns.

Research output is saved to `.premium/research/` and automatically picked up by all downstream skills.

## Option 1: Web + API

### Phase 1: Choose Web Framework

Ask: "Which web framework? 1. Next.js  2. React Router v7  3. Astro"

**Next.js path:** Tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (full mode).
- This runs the full Next.js orchestrator: research → init → configure → design system → features → audit
- Record the web design decisions it produces and carry them forward into API/mobile phases
- Wait for it to complete before proceeding to API phase

**Astro path:** Tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (full mode).
- This runs the full Astro orchestrator: research → init → configure → design system → features → audit
- Record the web design decisions it produces and carry them forward into API/mobile phases
- Wait for it to complete before proceeding to API phase

**React Router path:** Tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (full mode).
- This runs the full React Router orchestrator: research → init → configure → design system → features → audit
- Record the web design decisions it produces and carry them forward into API/mobile phases
- Wait for it to complete before proceeding to API phase

### Phase 2: API Setup

After the web frontend is scaffolded, tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (full mode).

The API skill handles:
- tRPC router setup with type-safe procedures
- Drizzle ORM + Neon (Postgres) schema
- Clerk authentication middleware
- Stripe webhook handlers
- Inngest background jobs
- Sentry error tracking
- API route testing

### Phase 3: Growth & Quality

After both frontend and API are done:
1. Invoke `growth` (reads `references/growth.md`) — CRO optimization sequence
2. Invoke `humanize` (reads `references/humanize.md`) — audit and fix all copy
3. Invoke `audit` (reads `references/audit.md`) — cross-platform quality check

## Option 2: Mobile + API

### Phase 1: Choose Mobile Platform(s)

Ask: "Which mobile platform(s)? 1. iOS only  2. Android only  3. Both iOS and Android"

**iOS path:** Tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (full mode).
- Runs the full iOS orchestrator: research → init → configure → design system → features → audit
- Capture its recorded visual strategy and what intentionally stays native/plain
- Covers SwiftUI, StoreKit 2, HealthKit, Sign in with Apple

**Android path:** Tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (full mode).
- Runs the full Android orchestrator: research → init → configure → design system → features → audit
- Capture its recorded `android-design-direction` and what intentionally stays native/plain
- Covers Compose, Billing, Google Sign-In, Play Store setup

**Both platforms:** Run iOS first, then Android. The Android orchestrator should adapt iOS product intent into Android-native decisions rather than copy iOS tokens or chrome 1:1.

### Phase 2: API Setup

After mobile app(s) are scaffolded, tell the user to invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (full mode).

Key considerations for mobile APIs:
- Push notification endpoints (APNs for iOS, FCM for Android)
- StoreKit 2 server notifications / Play Billing server-side verification
- Deep link / universal link configuration
- App Clip / Instant App endpoints if applicable

### Phase 3: Growth & Quality

1. Invoke `growth` — CRO sequence tailored to mobile (App Store, Google Play optimization)
2. Invoke `humanize` — audit all copy across Swift/Kotlin files and store metadata
3. Invoke `audit` — cross-platform quality check

## Option 3: Full Stack (Web + Mobile + API)

Run all phases in this order:

### Phase 1: Research
Invoke `research` (already done in Step 2 above).

### Phase 2: Web Frontend
Choose Next.js or Astro. Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (full mode) or `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (full mode).

### Phase 3: Mobile App(s)
Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (full mode) and/or `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (full mode).

The mobile plugins should reference web decisions (brand direction, API contracts, auth provider) to maintain consistency while still adapting UI to native platform rules.

### Phase 4: Shared API
Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@api` (full mode).

The API skill detects all connected clients (web + mobile) and generates:
- Unified auth middleware (Clerk works across web and mobile)
- Shared type definitions exported for both Next.js and mobile clients
- Platform-specific push notification routing
- Unified analytics pipeline (PostHog web + mobile SDKs)

### Phase 5: Growth
Invoke `growth` — detects all platforms and runs the CRO sequence for each:
- Web: landing page, signup flow, paywall
- iOS: onboarding, StoreKit paywall, App Store metadata
- Android: onboarding, Play Billing paywall, Play Store metadata

### Phase 6: Humanize
Invoke `humanize` — scans all platforms (Swift, Kotlin, TSX/JSX) for AI-isms and rewrites.

### Phase 7: Audit
Invoke `audit` — runs cross-platform quality checks. At the end, suggests platform-specific audits:
- `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (audit mode) for Axiom concurrency and SwiftUI patterns
- `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (audit mode) for Compose stability and ProGuard
- `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (audit mode) or `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (audit mode) for Core Web Vitals

## Phase: Dev Environment Setup (any option)

After the audit phase, set up the development environment for ongoing work:

1. **CodeRabbit** — Invoke `setup-coderabbit` to generate `.coderabbit.yaml` with tools matching the detected stack
2. **Claude Code automation** — Invoke `setup-automation` to configure hooks, permissions, and install domain-specific skills via `/find-skills`

These run last because they need the full project structure to detect the right tools and skills.

## Chaining Tips

- **Outputs feed inputs:** Research results in `.premium/research/` are automatically used by init, growth, and audit skills. Run research first.
- **Design consistency:** The web design system (Tailwind v4 + DaisyUI 5 tokens) should be defined before mobile. Mobile plugins can reuse brand intent, color family, and product hierarchy decisions, but they should restate them in native platform terms instead of copying web or iOS chrome 1:1.
- **API contract first:** If building mobile + web simultaneously, scaffold the API types (tRPC router) before building UI on either platform.
- **Don't re-run research:** If `.premium/research/` exists, downstream skills reuse it. Only re-run if your market or product has changed significantly.
- **Order matters for churn:** Run `growth` before `audit`. Growth generates copy and flows that audit then validates.
