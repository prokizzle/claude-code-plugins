---
name: astro
description: Use when building or improving an Astro web app with the premium stack (DaisyUI 5, Tailwind UI, Framer Motion, island components, Content Collections, Vercel). Accepts sub-commands: full, init, configure, create, refactor, audit, research, sanity-import. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/astro` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/astro/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/astro/full.md` | Complete transformation orchestrator |
| init | `references/astro/init.md` | Scaffold project, integrations, Content Collections |
| configure | `references/astro/configure.md` | Output mode, env vars, CMS, monitoring |
| create | `references/astro/create.md` | Design system, island components, typography |
| refactor | `references/astro/refactor.md` | Islands hydration, Astro Actions, View Transitions |
| audit | `references/astro/audit.md` | Zero-JS verification, islands, Content Collections |
| research | `references/astro/research.md` | Market and competitor research |
| sanity-import | `references/shared/sanity-media-import.md` | Process photo folder → Bedrock → Sanity |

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

1. Read the matched reference doc from `references/astro/`
2. Follow its instructions exactly
3. The design stack is: DaisyUI 5 + Tailwind UI (headless) + Framer Motion + Tailwind v4 + Astro island architecture
4. For research, delegate to `/premium-core research`
