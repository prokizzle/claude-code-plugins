# TanStack Specialist Path

Use this workflow when the team is explicitly asking about TanStack, or when the stack decision hinges on whether TanStack should be lightweight or first-class.

## Goal

Produce a **TanStack adoption packet** that answers:
- how much TanStack to use
- whether the product should stay Next.js / React Router centric
- whether TanStack Router or TanStack Start is actually justified
- what the next concrete premium-web command should be

## Phase 0: Gather context

Ask the user:
1. New app or existing app?
2. Is the framework already chosen? (`nextjs` / `react-router` / `astro` / unknown)
3. Is the product mostly content, mostly app, or hybrid?
4. Does it have dense tables, faceting, advanced filters, or long multi-step forms?
5. Is typed route-state / URL-state a major product concern?
6. Are they explicitly asking for TanStack Router or TanStack Start, or just better server-state handling?

Then read `references/web/stack-selection-matrix.md` before recommending anything.

## Phase 1: Choose the TanStack level

Recommend exactly one level:

### 1. Query only

Choose when:
- the main need is server-state fetching, caching, invalidation, or optimistic updates
- the product can stay framework-centric (Next.js App Router or React Router v7)
- route-state complexity is moderate

Default posture:
- preferred for many app-heavy React Router surfaces
- common for client-heavy Next.js surfaces
- do **not** add Router / Start just because Query is helpful

### 2. Query + Table/Form/Virtual

Choose when:
- the app has dense admin dashboards or internal-tool workflows
- tables, filters, bulk actions, long forms, or list virtualization are central
- the value comes from data UX, not from changing the app framework

Default posture:
- keep the current framework unless framework pain is already obvious
- add only the TanStack packages that remove real UX complexity

### 3. TanStack Router

Choose when:
- the product is app-heavy and route-state heavy
- typed search params, nested route layouts, and URL-driven UX are first-class concerns
- React Router ergonomics are not enough for the team’s preferred architecture

Guardrail:
- prefer this for React/Vite-style app platforms, not content-led sites
- if the product is still largely content or SEO-led, this is usually the wrong move

### 4. TanStack Start

Choose only when:
- the team explicitly wants a TanStack-first platform
- they are comfortable absorbing extra framework surface area
- they want Router-first architecture as a strategic choice, not a trend chase

Guardrail:
- TanStack Start is opt-in, not default
- if Next.js or React Router already solves the problem cleanly, stay there

## Phase 2: Keep stack posture coherent

The TanStack decision does **not** change the plugin’s core posture:
- Vercel stays the default frontend/runtime layer
- choose one primary backend owner
- prefer Firebase before AWS when both solve the product and Firebase is materially simpler
- prefer Supabase/Postgres-first stacks when relational modeling and SQL workflows dominate
- use Zustand only for shared client workflow/UI state, never as the primary server-data store

Anti-patterns to reject:
- TanStack-everything by default
- adopting Start just because the team already wants Query
- stacking Supabase, Firebase, and AWS as co-equal backends
- using Zustand instead of backend/query state

## Phase 3: Approval gate

Before handing off to implementation, ask the user to approve:
- recommended TanStack level
- recommended framework posture
- backend owner posture
- next implementation command

## Output format

Present:

TanStack Adoption Packet for {Product}
- Framework posture: {Next.js / React Router / Astro + app split / TanStack-first}
- TanStack level: {Query only / Query + Table/Form/Virtual / Router / Start}
- Why: {2-4 bullets tied to product shape}
- Rejected alternatives: {1-2 bullets}
- Backend owner: {Firebase / Supabase / AWS / custom}
- State ownership: {TanStack Query / router state / local state / Zustand for workflow state only}
- Risks to watch: {surface area, team familiarity, over-complexity, lock-in}
- Next command: {`npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (full mode) | `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (full mode) | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-web` (full mode)}

## Handoff rules

- If Next.js remains the right framework, continue with `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (full mode)
- If React Router remains the right framework, continue with `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (full mode)
- If the product is hybrid and Astro still makes sense for public content, keep Astro for content and route the app work to the chosen app framework separately
- If the user is only asking for a decision, stop after the adoption packet and approval gate