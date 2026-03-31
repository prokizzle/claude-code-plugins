---
name: premium-android
description: Use when building or improving an Android app with the premium stack (Gradle, Hilt, Orbit MVI, Material 3, Compose, Play Billing). Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, research. Run without args for guided selection.
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/premium-android` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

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

### No args — Interactive menu

Present to the user:

> What would you like to do with your Android app?
>
> 1. full          — Complete premium transformation (detects state, chains everything)
> 2. init          — Scaffold Gradle project and infrastructure
> 3. configure     — Signing, ProGuard, build configurations
> 4. create        — Material 3 design system, animations, paywall
> 5. refactor      — Orbit MVI migration, design tokens
> 6. audit         — Architecture, Compose stability, quality review
> 7. notifications — Push and local notification setup
> 8. research      — Market and competitor research
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `references/`
2. Follow its instructions exactly
3. For research, delegate to `/premium-core research`
