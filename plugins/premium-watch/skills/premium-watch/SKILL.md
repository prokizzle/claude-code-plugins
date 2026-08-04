---
name: premium-watch
description: "Use when designing or building watchOS apps, implementing WatchKit/SwiftUI watch interfaces, choosing watch interaction patterns, designing complications, or optimizing for wrist-worn glanceability. Accepts sub-commands: full, init, configure, create, refactor, audit, research, design-patterns, screenshots. Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference file | Purpose |
|---------|---------------|---------|
| full | `references/full.md` | Complete transformation orchestrator |
| init | `references/init.md` | Scaffold watchOS target, WatchConnectivity, extension |
| configure | `references/configure.md` | Signing, complication families, HealthKit entitlements |
| create | `references/create.md` | Watch design system, complications, glance layouts, haptics |
| refactor | `references/refactor.md` | MVI migration, battery optimization, background refresh |
| audit | `references/audit.md` | 14-area quality scan |
| research | `references/research.md` | watchOS market research |
| design-patterns | `references/design-patterns.md` | Category-specific watch UX patterns (fitness, health, productivity, etc.) |
| screenshots | `references/screenshots-capture.md` | App Store screenshot capture and upload for watchOS |

### No args — Interactive menu

Present to the user:

> **Premium Watch** — what would you like to do?
>
> 1. full            — Complete premium transformation (detects state, chains everything)
> 2. init            — Scaffold watchOS target, Watch Connectivity, extension setup
> 3. configure       — Signing, capabilities, complication families
> 4. create          — Watch design system, complications, glance layouts, haptics
> 5. refactor        — MVI migration, battery optimization, background refresh
> 6. audit           — 14-area quality scan
> 7. research        — watchOS market research
> 8. design-patterns — Category-specific watch UX patterns reference
> 9. screenshots    — App Store screenshot capture and upload
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc at `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`
2. Follow its instructions exactly
3. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)
