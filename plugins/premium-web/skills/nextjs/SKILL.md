---
name: nextjs
description: Use when building or improving a Next.js web app with the premium stack (DaisyUI 5, Tailwind UI, Framer Motion, Turborepo, tRPC, Vercel). Accepts sub-commands: full, init, configure, create, refactor, audit, research, sanity-import. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/nextjs` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/nextjs/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/nextjs/full.md` | Complete transformation orchestrator |
| init | `references/nextjs/init.md` | Scaffold Turborepo, packages, auth, DB |
| configure | `references/nextjs/configure.md` | Env vars, middleware, CMS, monitoring |
| create | `references/nextjs/create.md` | Design system, components, typography, animations |
| refactor | `references/nextjs/refactor.md` | Service layer, tRPC, Server Components migration |
| audit | `references/nextjs/audit.md` | Core Web Vitals, bundle, Lighthouse, security, a11y |
| research | `references/nextjs/research.md` | Market and competitor research |
| sanity-import | `references/shared/sanity-media-import.md` | Process photo folder → Bedrock → Sanity |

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

1. Read the matched reference doc from `references/nextjs/`
2. Follow its instructions exactly
3. The design stack is: DaisyUI 5 + Tailwind UI (headless) + Framer Motion + Tailwind v4 + Next.js App Router
4. For research, delegate to `/premium-core research`
