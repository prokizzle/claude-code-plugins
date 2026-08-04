---
name: premium-ios
description: "Use when building or improving an iOS 26+ app with the premium stack (Tuist, MVI, Liquid Glass, SwiftData, StoreKit 2, App Intents, Axiom). Accepts sub-commands: full, init, configure, create, refactor, audit, notifications, ui-kit, chrome, research, paywall, graphics. Run without args for guided selection."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them. Read references as: `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `${CLAUDE_PLUGIN_ROOT}/references/` and follow it. If no args or unrecognized, present the menu below.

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
| graphics | references/graphics.md | Graphics-rich app creation: custom rendering, designer assets, illustration pipelines |
| paywall | `references/paywall-orchestrator.md` | End-to-end subscriptions: pricing strategy, ASC setup, StoreKit paywall, screenshots |

### No args — Interactive menu

Present to the user:

> **Premium iOS** — what would you like to do?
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
> 11. graphics     — Custom rendering, designer assets, illustration pipelines
> 12. paywall      — End-to-end subscriptions: pricing, ASC setup, StoreKit paywall, screenshots
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc at `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`
2. Follow its instructions exactly
3. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode)

### Key References (read from `${CLAUDE_PLUGIN_ROOT}/references/`)

- `ios26-modernization.md` — iOS 26 deprecated → modern mapping (used by create, refactor, audit)
- `aws-setup.md` — AWS Bedrock + IAM profile configuration
- `detection-rules.md` — 14 detection areas for project state classification
