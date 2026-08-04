---
name: premium-android
description: "Use when building or improving an Android app with the premium stack (Gradle, Hilt, Orbit MVI, Material 3, Compose, Play Billing). Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, research, paywall. Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete transformation orchestrator |
| init | `references/init.md` | Scaffold Gradle, version catalog, Hilt |
| configure | `references/configure.md` | Signing, ProGuard, build configs, Gradle |
| create | `references/create.md` | Material 3 design system, Lottie, typography, paywall |
| refactor | `references/refactor.md` | Orbit MVI migration, design tokens, Compose patterns |
| audit | `references/audit.md` | Compose stability, recomposition, architecture, a11y |
| notifications | `references/notifications-workflow.md` | Push/local notification architecture |
| research | `references/research.md` | Market and competitor research |
| ui-kit | references/ui-kit.md | Compose component library |
| chrome | references/chrome-theming.md | TopAppBar, BottomNav, NavigationRail, SystemBars theming |
| graphics | references/graphics.md | Graphics-rich app creation: custom rendering, designer assets, illustration pipelines |
| paywall | `references/paywall-orchestrator.md` | End-to-end subscriptions: pricing strategy, Play Console setup, Play Billing paywall, screenshots |

### No args — Interactive menu

Present to the user:

> **Premium Android** — what would you like to do?
>
> 1. full          — Complete premium transformation (detects state, chains everything)
> 2. init          — Scaffold Gradle project and infrastructure
> 3. configure     — Signing, ProGuard, build configurations
> 4. create        — Material 3 design system, animations, paywall
> 5. refactor      — Orbit MVI migration, design tokens
> 6. audit         — Architecture, Compose stability, quality review
> 7. notifications — Push and local notification setup
> 8. research      — Market and competitor research
> 9. ui-kit        — Compose component library
> 10. chrome       — TopAppBar, BottomNav, NavigationRail theming
> 11. graphics     — Custom rendering, designer assets, illustration pipelines
> 12. paywall      — End-to-end subscriptions: pricing, Play Console setup, Play Billing paywall, screenshots
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `${CLAUDE_PLUGIN_ROOT}/references/`
2. Follow its instructions exactly
3. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)
