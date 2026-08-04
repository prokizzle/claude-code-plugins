---
name: astro
description: "Use when building or improving an Astro web app with the premium stack (DaisyUI 5, Tailwind UI, Framer Motion, island components, Content Collections, Vercel). Accepts sub-commands: full, init, configure, create, refactor, audit, research, sanity-import. Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/astro/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/astro/full.md` | Complete transformation orchestrator |
| init | `${CLAUDE_PLUGIN_ROOT}/references/astro/init.md` | Scaffold project, integrations, Content Collections |
| configure | `${CLAUDE_PLUGIN_ROOT}/references/astro/configure.md` | Output mode, env vars, CMS, monitoring |
| create | `${CLAUDE_PLUGIN_ROOT}/references/astro/create.md` | Design system, island components, typography |
| refactor | `${CLAUDE_PLUGIN_ROOT}/references/astro/refactor.md` | Islands hydration, Astro Actions, View Transitions |
| audit | `${CLAUDE_PLUGIN_ROOT}/references/astro/audit.md` | Zero-JS verification, islands, Content Collections |
| research | `${CLAUDE_PLUGIN_ROOT}/references/astro/research.md` | Market and competitor research |
| sanity-import | `${CLAUDE_PLUGIN_ROOT}/references/shared/sanity-media-import.md` | Process photo folder → Bedrock → Sanity |

### No args — Interactive menu

Present to the user:

> What would you like to do with your Astro app?
>
> 1. full       — Complete premium transformation (detects state, chains everything)
> 2. init       — Scaffold project structure and infrastructure
> 3. configure  — Output mode, CMS, monitoring setup
> 4. create     — Design system, island components, animations
> 5. refactor   — Islands hydration, Astro Actions, View Transitions
> 6. audit      — Zero-JS verification, quality audit
> 7. research      — Market and competitor research
> 8. sanity-import — Process a photo folder through AI analysis, Bedrock editing, and Sanity upload
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/astro/`
2. Follow its instructions exactly
3. The design stack is: DaisyUI 5 + Tailwind UI (headless) + Framer Motion + Tailwind v4 + Astro island architecture
4. Default to Vercel for the frontend/runtime and keep Astro focused on content-led or hybrid surfaces unless there is a clear reason to over-index on app-heavy islands.
5. Prefer Firebase before AWS when a managed secondary backend is needed quickly; prefer Supabase/Postgres-first stacks when relational modeling or dashboard-heavy data shapes dominate.
6. If the team explicitly wants a TanStack-first platform, route through `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before committing Astro as the only app architecture.
7. Before provider-specific mutation (Vercel, AWS, Firebase/gcloud, Supabase, Neon, Sentry, Bedrock), read `${CLAUDE_PLUGIN_ROOT}/references/shared/tool-first-auth-gates.md` and authenticate/discover context first.
8. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)
