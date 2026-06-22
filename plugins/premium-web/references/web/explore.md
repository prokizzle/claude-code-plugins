# Premium Web — Explore

Lightweight exploration flow: brainstorm an idea, research the market, and arrive at a framework + stack decision. Does NOT build anything — just produces a decision and plan.

This is the **plugin-level discovery phase**. After the framework is chosen, framework-specific skills use `research` for deeper platform-specific enrichment.

## Step 1: Idea Capture

Ask the user:
1. **What's the idea?** — One sentence
2. **Who is it for?** — Target audience
3. **How does it make money?** — Revenue model
4. **What's the MVP?** — Minimum scope to validate

## Step 2: Brainstorm

Invoke `npx skills use Finesssee/linear-cli@brainstorming` to explore the idea space:
- Alternative approaches to the same problem
- Feature prioritization (must-have vs nice-to-have)
- Technical risks and unknowns
- Competitive moat

Use thinking-graph MCP to map connections between features, audiences, and revenue.

## Step 3: Quick Research

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with the idea context. Focus on:
- Top 3-5 competitors (tech stacks, design quality, pricing)
- Category design patterns
- SEO landscape (keyword difficulty, content gaps)

If research providers unavailable: "Skipping research — recommendations based on product description only."

## Step 4: Framework Recommendation

Read `references/web/stack-selection-matrix.md` and recommend **Next.js, React Router v7, Astro, or a hybrid split**.

Present the decision matrix:

| Factor | Your Product | Next.js Fit | React Router v7 Fit | Astro Fit |
|--------|-------------|-------------|---------------------|-----------|
| Content vs. Interaction | {assessment} | {score} | {score} | {score} |
| SEO Criticality | {assessment} | {score} | {score} | {score} |
| Route-state/App-shell complexity | {assessment} | {score} | {score} | {score} |
| Real-time or offline needs | {assessment} | {score} | {score} | {score} |
| Auth + data ownership complexity | {assessment} | {score} | {score} | {score} |
| Existing cloud/vendor constraints | {assessment} | {score} | {score} | {score} |

Also decide whether TanStack should be used as:
- **Query only** — default for server state in app-heavy React Router or client-heavy Next.js flows
- **Query + Table/Form/Virtual** — when the app is dense, data-driven, and URL-state heavy
- **TanStack-first stack** — only when the team explicitly wants a TanStack-centered app platform

If the user explicitly wants TanStack Router, TanStack Start, or a TanStack-centered architecture review, invoke `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before finalizing the framework recommendation.

**Recommendation:** {framework + stack profile} because {reasoning}. Include 1-2 rejected alternatives and why they lost.

## Step 5: Stack + Plan

Present the recommended stack and a phase-by-phase build plan:

```
Recommended Stack for {Product Name}
═════════════════════════════════════

  Framework:   {recommendation}
  Styling:     Tailwind v4 + DaisyUI 5 + Tailwind UI patterns
  Backend:     {Firebase / Supabase / AWS / none}
  Auth:        {backend-native / Clerk / custom / none}
  State:       {TanStack Query / loaders-only / Zustand for client workflows only}
  Hosting:     {Vercel / split frontend-backend / AWS only if required}
  Observability: {Sentry + PostHog + Vercel Analytics / Sentry + OTel + CloudWatch / lightweight baseline}
  Integrations: {Resend / Upstash / Neon / marketplace picks only if they are the simplest efficient option}

Build Plan:
  1. Init — Scaffold project, auth, database
  2. Design — Color palette, typography, component selection
  3. Build — Core pages and features
  4. Marketing — Copy, CRO, launch strategy
  5. Launch — Monitoring, audit, ship

Ready to build? Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (full mode) to start.
```

## Output

This skill produces a **decision document** only. To execute, the user runs:
- `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (full mode) — full orchestration
- `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (full mode) — if they chose Next.js
- `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (full mode) — if they chose React Router v7
- `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (full mode) — if they chose Astro
- `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) — if they want a TanStack-specific adoption packet first

If the framework is already chosen and the user wants deeper framework-specific prep before implementation, run that framework's `research` verb first.
