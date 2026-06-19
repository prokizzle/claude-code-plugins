---
name: tanstack
description: Use when deciding whether a web product should stay Query-only, adopt TanStack Table/Form/Virtual, or move to TanStack Router / TanStack Start as a first-class architecture. Produces a TanStack adoption packet, then routes to `/premium-web nextjs` or `/premium-web react-router` once the posture is clear. Accepts sub-commands: full. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/tanstack/` and follow it. Also read `${CLAUDE_PLUGIN_ROOT}/references/web/stack-selection-matrix.md` before recommending TanStack scope, framework posture, or backend ownership. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `${CLAUDE_PLUGIN_ROOT}/references/tanstack/full.md` | Decide whether to use Query-only, Query + Table/Form/Virtual, TanStack Router, or TanStack Start |

### No args — Interactive menu

Present to the user:

> What TanStack decision do you need to make?
>
> 1. full — Decide the right TanStack adoption level and framework fit
>
> Or describe your app and I’ll recommend whether TanStack should stay lightweight or become a first-class platform choice.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/tanstack/`
2. Follow it as a decision-and-routing workflow, not a code-generation workflow
3. Default to Query-only unless denser data UX or typed route-state needs justify more TanStack surface area
4. Treat TanStack Start as opt-in, not default
5. Keep the plugin posture intact: Vercel-primary frontend, one primary backend owner, Firebase before AWS when both solve the product cleanly
6. After the decision packet is approved, route implementation to `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` or `npx skills use feeling-mindful/feeling-mindful-plugins@react-router`