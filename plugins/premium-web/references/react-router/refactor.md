# React Router v7 Refactor

Detect and fix code-level routing, data, and state issues.

## Step 1: Detection

Look for:
- oversized route components
- data fetching inside components that should live in loaders/actions or query hooks
- duplicated backend calls
- URL state living only in local state
- Zustand holding server truth

Also load the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run these alongside framework-specific checks. If external signal sources are available (vibe-check-mcp, Factory Droids), query them in parallel — see `premium-core/references/shared/vibe-check-integration.md` and `premium-core/references/shared/factory-integration.md`.

Present the concrete refactor opportunities before changing anything major.

## Step 2: Route-module cleanup

Refactor toward:
- small route modules
- clean loader/action ownership
- thin presentational components
- shared data helpers behind a single client/service layer

## Step 3: Query + state ownership cleanup

- Move server state to TanStack Query when the app benefits from caching/invalidation
- Keep route-derived state in the router/search params
- Shrink or remove Zustand stores that duplicate server truth
- Retain Zustand only for shared workflow/UI state

## Step 4: Dense UX improvements

If the app is table/filter/form heavy, introduce or tighten:
- TanStack Table for large data grids
- TanStack Virtual for large lists/tables
- TanStack Form only if form complexity warrants it

## Step 5: Copy + Anti-AI Quality Pass

If copy issues or AI-isms were detected:

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) for copy. For a full anti-AI quality pass across all categories (code structure, architecture, error handling, naming, comments, etc.), invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode). See `premium-core/references/makeover.md`.

## Step 6: Verify

Run build/tests/typecheck and summarize:
- what moved into route loaders/actions/query hooks
- what left Zustand
- what architectural risks remain