---
name: premium-web
description: Use when starting a new web project, exploring an idea, or needing help choosing between Next.js, React Router v7, Astro, and complementary stack pieces like TanStack, Supabase, Firebase, AWS, Zustand, Vercel, and observability. Orchestrates framework selection, stack selection, design direction, codebase generation, assets, marketing, and launch.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/web/` and follow it. For `full` and `explore`, also read `${CLAUDE_PLUGIN_ROOT}/references/web/stack-selection-matrix.md` before recommending a stack. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/web/full.md` | Complete orchestrator — idea to launch |
| explore | `${CLAUDE_PLUGIN_ROOT}/references/web/explore.md` | Top-level idea exploration + stack decision before entering a framework-specific workflow |
| design | `${CLAUDE_PLUGIN_ROOT}/references/web/design.md` | Design direction with DaisyUI 5 primitives + Tailwind UI reference patterns |

### No args — Interactive menu

Present to the user:

> **Premium Web** — what would you like to do?
>
> 1. **full**    — Take an idea from zero to launched product (explores, picks framework, builds everything)
> 2. **explore** — Explore a product idea, research the market, and decide on framework + stack
> 3. **design**  — Choose design direction, pick DaisyUI/Tailwind UI patterns, establish visual identity
>
> **Already know your framework or stack posture?** Jump directly to:
> - `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` — Next.js App Router workflows
> - `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` — React Router v7 app workflows
> - `npx skills use feeling-mindful/feeling-mindful-plugins@astro` — Astro island architecture workflows
> - `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` — TanStack adoption and framework-fit specialist
> - `npx skills use feeling-mindful/feeling-mindful-plugins@api` — Backend API services
>
> Or describe your idea and I'll guide you through the whole process.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/web/`
2. Follow its instructions exactly
3. Use `${CLAUDE_PLUGIN_ROOT}/references/web/stack-selection-matrix.md` to choose the primary framework, backend owner, auth owner, state model, hosting, and observability.
4. Prefer one primary system of record for auth/data/storage. Avoid stacking Supabase, Firebase, and AWS as co-equal backends unless there is a clear boundary.
5. Prefer TanStack Query for server state in app-heavy web stacks. Use Zustand only for shared client workflow/UI state, not as the source of truth for server data.
6. Default to Vercel for the frontend, prefer Firebase before AWS when a secondary backend choice is needed, and optimize for simplest efficient architecture rather than a Vercel-only stack.
7. If the user explicitly wants a TanStack-centered path or needs help deciding between Query-only vs deeper TanStack adoption, invoke `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode) before locking the implementation plan.
8. `explore` is the plugin-level discovery and stack-selection phase. Framework-specific skills use `research` for platform-specific enrichment after a framework has been chosen.
9. When delegating to framework-specific skills, invoke them directly (e.g., `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (init mode), `npx skills use feeling-mindful/feeling-mindful-plugins@react-router` (full mode), `npx skills use feeling-mindful/feeling-mindful-plugins@tanstack` (full mode))
10. When delegating to other plugins, invoke them directly (e.g., `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode))
11. Before writing any React hooks or custom React utility logic, invoke `npx skills use feeling-mindful/feeling-mindful-plugins@rooks` to check if a Rooks hook already solves the problem.
12. Before any provider-specific work (AWS, Bedrock, Vercel, Firebase/gcloud, Sentry, Linear, Supabase, Neon), follow `${CLAUDE_PLUGIN_ROOT}/references/shared/tool-first-auth-gates.md`: prefer MCP/CLI, authenticate first, discover org/project/profile context, and use `/find-skills` if support is missing.
13. For growth, conversion, SEO, content, paid acquisition, and launch work, default to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) so the full `marketing-skills` surface is considered rather than only the legacy CRO subset.
