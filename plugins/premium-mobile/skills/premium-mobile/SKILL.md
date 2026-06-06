---
name: premium-mobile
description: Use when building or improving an iOS 26+ and/or Android app with the premium Expo stack (Expo SDK 54+, Expo Router, EAS, RevenueCat, @expo/ui Liquid Glass + Material 3, Unistyles, Zustand, Expo Modules API, Bedrock, Axiom). Targets both platforms from single codebase. Accepts sub-commands: full, init, configure, create, refactor, audit, brownfield, native-module, research, paywall. Run without args for guided selection.
---

## Plugin Root

All reference docs live in `${CLAUDE_PLUGIN_ROOT}/references/`. Read as `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`.

## Router

Parse args for a sub-command. If found, read the matching reference doc and follow it. If no args, present the menu.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete transformation (greenfield + brownfield) |
| init | `references/init.md` | Scaffold Expo project, EAS, Unistyles, RevenueCat |
| configure | `references/configure.md` | EAS build configs, signing, app.json |
| create | `references/create.md` | Visual strategy, Unistyles design system, Expo Router, components, paywall UI |
| refactor | `references/refactor.md` | Expo/RN patterns, Zustand migration, platform integration |
| audit | `references/audit.md` | 14-area scan + Axiom deep analysis |
| brownfield | `references/brownfield-extraction.md` | Audit native app -> extract into Expo Modules -> Expo shell -> migrate |
| native-module | `references/native-module-authoring.md` | Author Expo Modules (Swift/Kotlin -> JS bridge) |
| research | `references/research.md` | Market research + Apple platform capabilities |
| paywall | `references/paywall-orchestrator.md` | End-to-end subscriptions: pricing, RevenueCat, paywall UI, screenshots |

### No args — Interactive menu

> **Premium Mobile v1 (Expo)** — what would you like to do?
>
> 1. full           — Complete premium transformation (detects state, chains everything)
> 2. init           — Scaffold Expo project, EAS, Unistyles, RevenueCat
> 3. configure      — EAS build configs, signing, app.json
> 4. create         — Visual strategy, Unistyles design system, Expo Router, components
> 5. refactor       — Expo/RN patterns, Zustand migration, platform integration
> 6. audit          — 14-area quality scan + Axiom deep analysis
> 7. brownfield     — Extract native iOS/Android app into Expo Modules + Expo shell
> 8. native-module  — Author an Expo Module (Swift/Kotlin -> JS bridge)
> 9. research       — Market research + Apple platform capabilities
> 10. paywall       — End-to-end subscriptions: pricing, RevenueCat, paywall UI

### Execution

1. Read matched reference at `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`
2. Follow its instructions exactly
3. For research, delegate to `/premium-core research`

### Key References

- `expo-strategy.md` — Greenfield vs brownfield decision tree, stack overview
- `detection-rules.md` — 14 detection areas for project state classification
- `aws-setup.md` — AWS Bedrock + IAM profile configuration
