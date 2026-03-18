---
name: premium-ios
description: Use when building or improving an iOS app with the premium stack (Tuist, MVI, custom design system, StoreKit 2, push notifications). Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, ui-kit, chrome, research. Run without args for guided selection.
---

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete transformation orchestrator |
| init | `references/init.md` | Scaffold Tuist project, SPM deps |
| configure | `references/configure.md` | Signing, capabilities, entitlements, build configs |
| create | `references/create.md` | Design system, animations, typography, icons, paywall |
| refactor | `references/refactor.md` | MVI migration, design tokens, stock icon replacement |
| audit | `references/audit.md` | Architecture, design, build health, monetization, a11y |
| notifications | `references/notifications-workflow.md` | Push/local notification architecture |
| ui-kit | `references/ui-kit.md` | SwiftUI component library |
| chrome | `references/chrome-theming.md` | Nav bar, tab bar, toolbar theming |
| research | `references/research.md` | Market and competitor research |

### No args — Interactive menu

Present to the user:

> What would you like to do with your iOS app?
>
> 1. full          — Complete premium transformation (detects state, chains everything)
> 2. init          — Scaffold Tuist project and infrastructure
> 3. configure     — Signing, capabilities, entitlements
> 4. create        — Design system, animations, paywall
> 5. refactor      — MVI migration, design tokens
> 6. audit         — Architecture, quality, monetization review
> 7. notifications — Push and local notification setup
> 8. ui-kit        — SwiftUI component library
> 9. chrome        — Nav bar, tab bar, toolbar theming
> 10. research     — Market and competitor research
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc from `references/`
2. Follow its instructions exactly
3. For research, delegate to `/premium-core research`
