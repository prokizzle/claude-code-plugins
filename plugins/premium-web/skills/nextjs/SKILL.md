---
name: nextjs
description: "Use when building or improving a Next.js web app with the premium stack (DaisyUI 5, Tailwind UI, Framer Motion, Turborepo, tRPC, Vercel). Accepts sub-commands: full, init, configure, create, refactor, audit, research, sanity-import. Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/nextjs/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/full.md` | Complete transformation orchestrator |
| init | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/init.md` | Scaffold Turborepo, packages, auth, DB |
| configure | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/configure.md` | Env vars, middleware, CMS, monitoring |
| create | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/create.md` | Design system, components, typography, animations |
| refactor | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/refactor.md` | Service layer, tRPC, Server Components migration |
| audit | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/audit.md` | Core Web Vitals, bundle, Lighthouse, security, a11y |
| research | `${CLAUDE_PLUGIN_ROOT}/references/nextjs/research.md` | Market and competitor research |
| sanity-import | `${CLAUDE_PLUGIN_ROOT}/references/shared/sanity-media-import.md` | Process photo folder → Bedrock → Sanity |

### No args — Interactive menu

Present to the user:

> What would you like to do with your Next.js app?
>
> 1. full       — Complete premium transformation (detects state, chains everything)
> 2. init       — Scaffold project structure and infrastructure
> 3. configure  — Environment, middleware, CMS, monitoring setup
> 4. create     — Design system, components, animations
> 5. refactor   — Architecture improvements and migrations
> 6. audit      — Quality audit (performance, security, a11y)
> 7. research   — Market and competitor research
> 8. sanity-import — Process a photo folder through AI analysis, Bedrock editing, and Sanity upload
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/nextjs/`
2. Follow its instructions exactly
3. The design stack is: DaisyUI 5 + Tailwind UI (headless) + Framer Motion + Tailwind v4 + Next.js App Router
4. Default to Vercel for the frontend/runtime and choose one primary backend owner behind it.
5. Prefer Firebase before AWS when a managed secondary backend is needed quickly; prefer Supabase/Postgres-first stacks when relational modeling and SQL workflows dominate.
6. If the team explicitly wants a TanStack-first platform rather than Next.js-first ergonomics, route through `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before locking the plan.
7. Before provider-specific mutation (Vercel, AWS, Firebase/gcloud, Supabase, Neon, Sentry, Bedrock), read `${CLAUDE_PLUGIN_ROOT}/references/shared/tool-first-auth-gates.md` and authenticate/discover context first.
8. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)
