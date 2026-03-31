---
name: premium-ios
description: Use when building or improving an iOS 26+ app with the premium stack (Tuist, MVI, Liquid Glass, SwiftData, StoreKit 2, App Intents, Axiom). Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, ui-kit, chrome, research. Run without args for guided selection.
---

## Plugin Root

All reference docs live in **this plugin's directory**, not the user's project. When reading references, use the path shown in the "Base directory for this skill" header at the top of this skill's output. Strip `/skills/premium-ios` from that path to get the plugin root. For example, if the base directory is `/path/to/premium-ios/skills/premium-ios`, the plugin root is `/path/to/premium-ios`.

Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference file | Purpose |
|---------|---------------|---------|
| full | `references/full.md` | Complete transformation orchestrator |
| init | `references/init.md` | Scaffold Tuist project, SPM deps, AWS setup |
| configure | `references/configure.md` | Signing, capabilities, entitlements, build configs |
| create | `references/create.md` | Visual strategy, design system, OmniLottie animations, icons, paywall, App Intents, widgets |
| refactor | `references/refactor.md` | MVI migration, iOS 26 modernization, design tokens, platform integration |
| audit | `references/audit.md` | 14-area scan + Axiom deep analysis |
| notifications | `references/notifications-workflow.md` | Push/local notification architecture |
| ui-kit | `references/ui-kit.md` | SwiftUI component library |
| chrome | `references/chrome-theming.md` | Nav bar, tab bar, toolbar theming + Liquid Glass |
| research | `references/research.md` | Market research + Axiom Apple platform research |

### No args — Interactive menu

Present to the user:

> What would you like to do with your iOS app?
>
> 1. full          — Complete premium transformation (detects state, chains everything)
> 2. init          — Scaffold Tuist project, AWS setup, iOS 26 deployment target
> 3. configure     — Signing, capabilities, entitlements
> 4. create        — Visual strategy, design system, OmniLottie animations, icons, paywall, App Intents, widgets
> 5. refactor      — MVI migration, iOS 26 modernization, design tokens
> 6. audit         — 14-area quality scan + Axiom deep analysis
> 7. notifications — Push and local notification setup
> 8. ui-kit        — SwiftUI component library
> 9. chrome        — Nav bar, tab bar, Liquid Glass toolbar theming
> 10. research     — Market research + Apple platform capabilities
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Derive the plugin root from the "Base directory for this skill" header (strip `/skills/premium-ios`)
2. Read the matched reference doc at `<plugin-root>/references/<filename>.md` using the Read tool
3. Follow its instructions exactly
4. For research, delegate to `/premium-core research`

### Key References (read from `<plugin-root>/references/`)

- `ios26-modernization.md` — iOS 26 deprecated → modern mapping (used by create, refactor, audit)
- `aws-setup.md` — AWS Bedrock + IAM profile configuration
- `detection-rules.md` — 14 detection areas for project state classification
