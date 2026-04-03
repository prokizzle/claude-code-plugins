# React Router v7 Refactor

Detect and fix code-level routing, data, and state issues.

## Step 1: Detection

Look for:
- oversized route components
- data fetching inside components that should live in loaders/actions or query hooks
- duplicated backend calls
- URL state living only in local state
- Zustand holding server truth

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

## Step 5: Verify

Run build/tests/typecheck and summarize:
- what moved into route loaders/actions/query hooks
- what left Zustand
- what architectural risks remain