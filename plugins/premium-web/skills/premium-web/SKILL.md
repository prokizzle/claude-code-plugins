---
name: premium-web
description: Use when starting a new web project, exploring an idea, or needing help choosing between Next.js and Astro. Orchestrates framework selection, design direction, codebase generation, assets, marketing, and launch. Delegates to nextjs, astro, api, and marketing skills.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/premium-web` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/web/full.md` | Complete orchestrator — idea to launch |
| explore | `references/web/explore.md` | Idea exploration + framework decision |
| design | `references/web/design.md` | Design direction with Tailwind UI + DaisyUI |

### No args — Interactive menu

Present to the user:

> **Premium Web** — what would you like to do?
>
> 1. **full**    — Take an idea from zero to launched product (explores, picks framework, builds everything)
> 2. **explore** — Explore a product idea, research the market, and decide on framework + stack
> 3. **design**  — Choose design direction, pick Tailwind UI components, establish visual identity
>
> **Already know your framework?** Jump directly to:
> - `/premium-web:nextjs` — Next.js App Router workflows
> - `/premium-web:astro` — Astro island architecture workflows
> - `/premium-web:api` — Backend API services
>
> Or describe your idea and I'll guide you through the whole process.

### Execution

1. Read the matched reference doc from `references/web/`
2. Follow its instructions exactly
3. When delegating to framework-specific skills, invoke them directly (e.g., `/premium-web:nextjs init`)
4. When delegating to other plugins, invoke them directly (e.g., `/premium-core research`)
