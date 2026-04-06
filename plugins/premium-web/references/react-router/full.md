# React Router v7 Full Orchestrator

Smart orchestrator for React Router v7 projects. It chains research, init, configure, refactor, create, and audit while keeping stack choices coherent.

## Prerequisites

Before starting, verify:
- Node.js 18+ installed
- pnpm installed
- Vercel CLI available if using Vercel
- `thinking-graph`, `context7`, and `better-icons` MCPs available
- `premium-core` plugin enabled

## Phase 0: Context + Mode

Ask the user:
1. Product name
2. Product category
3. One-sentence description
4. New app or existing app?
5. Preferred backend owner: unknown / Firebase / Supabase / AWS / custom

Read `references/web/stack-selection-matrix.md` before proceeding.

## Phase 1: Research

If recent research is not already present, run `/premium-web react-router research`.

This should produce:
- competitor patterns
- framework fit notes
- backend ownership recommendation
- observability baseline

## Phase 2: Detection + Plan

For existing apps, detect:
- routing shape
- loader/action usage
- state ownership
- backend/auth ownership
- observability coverage

Present a plan using only the necessary verbs:
- `init` for missing foundation
- `configure` for hosting/env/auth/data/monitoring gaps
- `refactor` for routing/state architecture issues
- `create` for premium UI and product surface gaps
- `audit` for final quality review

## Phase 3: Init

Run `/premium-web react-router init` for missing foundation.

Gate: verify the app builds before moving on.

## Phase 4: Configure + Refactor

Run `/premium-web react-router configure` for environment, auth, data, hosting, integrations, and observability.

Run `/premium-web react-router refactor` for route modules, loader/action design, Query usage, and Zustand cleanup.

Gate: user reviews major architecture changes.

## Phase 5: Create

Run `/premium-web react-router create` for the premium design system, app shell polish, dense table/form UX, motion, and icons.

If growth surfaces are needed, invoke the relevant marketing skills directly after product direction is stable.

Invoke `/premium-core reasoning makeover` for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `/premium-core humanize` if makeover is not available.

## Phase 6: Audit

Run `/premium-web react-router audit`.

Check:
- routing correctness
- server/client state ownership
- performance and bundle health
- security and secrets handling
- Sentry and analytics coverage

## Default posture

- Prefer React Router v7 Framework Mode
- Prefer TanStack Query for server state
- Add Table/Form/Virtual only when justified
- Use Zustand only for shared UI/workflow state
- Default frontend hosting to Vercel unless strong AWS constraints say otherwise
- Prefer Firebase before AWS when both solve the product cleanly; use AWS when integrations, compliance, or operations clearly require it
- Prefer simplest efficient architecture over forcing Vercel-native-only choices