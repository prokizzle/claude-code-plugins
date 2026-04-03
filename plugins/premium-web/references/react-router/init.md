# React Router v7 Init

Scaffold missing infrastructure for a React Router v7 project. Detection-first: only add what does not exist.

## Step 1: Detection

Identify missing foundation:
- React Router Framework Mode or route file structure
- Vite app shell
- shared UI/token foundation
- backend SDK bootstrap
- observability baseline

Present what's missing and confirm scope.

## Step 2: App scaffold

Create or verify:
- `src/routes/` route-module structure
- root app shell and layout boundaries
- route-level loaders/actions pattern
- Tailwind v4 + DaisyUI 5 configuration
- shared `lib/` for env, clients, and utilities

## Step 3: Data/bootstrap

Based on the chosen backend owner:
- Supabase: client/server helpers and env placeholders
- Firebase: app bootstrap and feature clients
- AWS/custom: thin API client boundary and env config

Do not mix multiple primary backend bootstraps.

## Step 4: UI baseline

Create scaffold only:
- theme tokens
- app shell primitives
- `cn()` utility
- icon wrapper
- query provider if TanStack Query is selected

## Step 5: Verify

Run the smallest build/typecheck command available and confirm the scaffold compiles.