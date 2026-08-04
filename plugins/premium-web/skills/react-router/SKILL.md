---
name: react-router
description: "Use when building or improving a React Router v7 web app with a premium stack. Supports Framework Mode, Vite/Vercel deployments, optional TanStack Query/Table/Form/Virtual, Supabase/Firebase/AWS backends, Zustand for client workflow state, and observability baselines. Accepts sub-commands: full, init, configure, create, refactor, audit, research."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/react-router/` and follow it. Also read `${CLAUDE_PLUGIN_ROOT}/references/web/stack-selection-matrix.md` before choosing backend, auth, state, hosting, or observability.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/react-router/full.md` | Complete transformation orchestrator |
| init | `${CLAUDE_PLUGIN_ROOT}/references/react-router/init.md` | Scaffold React Router v7 app foundation |
| configure | `${CLAUDE_PLUGIN_ROOT}/references/react-router/configure.md` | Configure env, hosting, auth, data, observability |
| create | `${CLAUDE_PLUGIN_ROOT}/references/react-router/create.md` | Build premium UI system, data-heavy UX, animations |
| refactor | `${CLAUDE_PLUGIN_ROOT}/references/react-router/refactor.md` | Move to route modules, loaders/actions, better state ownership |
| audit | `${CLAUDE_PLUGIN_ROOT}/references/react-router/audit.md` | Audit routing, state, performance, security, observability |
| research | `${CLAUDE_PLUGIN_ROOT}/references/react-router/research.md` | Market and competitor research with framework fit |

### No args — Interactive menu

Present to the user:

> What would you like to do with your React Router app?
>
> 1. full       — Complete premium transformation
> 2. init       — Scaffold app shell, routes, state, backend baseline
> 3. configure  — Hosting, env, auth, monitoring, integrations
> 4. create     — Design system, tables/forms, motion, product UI
> 5. refactor   — Route/data/state architecture improvements
> 6. audit      — Quality audit (routing, state, performance, security)
> 7. research   — Market and competitor research
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/react-router/`
2. Follow its instructions exactly
3. Default stack: React Router v7 Framework Mode + Tailwind v4 + DaisyUI 5 + Tailwind UI reference patterns + Framer Motion
4. Prefer TanStack Query for server state; add Table/Form/Virtual only if the product is data-dense enough to justify them
5. Use Zustand only for shared client workflow/UI state, never as the primary server-data store
6. Before provider-specific mutation (Vercel, AWS, Firebase/gcloud, Supabase, Neon, Sentry), read `${CLAUDE_PLUGIN_ROOT}/references/shared/tool-first-auth-gates.md` and authenticate/discover context first.
7. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)