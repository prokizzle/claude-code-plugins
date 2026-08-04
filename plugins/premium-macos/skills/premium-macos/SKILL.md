---
name: premium-macos
description: "Use when building or improving a macOS Tahoe app — AppKit + SwiftUI hybrid, Liquid Glass, window management, menu bar, distribution. Sub-commands: full, init, create, refactor, audit, research."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/premium-macos` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete transformation orchestrator — runs init, create, refactor, growth, humanize, screenshots, audit |
| init | `references/macos-init.md` | Scaffold macOS target, signing, sandbox, Sentry, distribution strategy |
| create | `references/macos-appkit.md` + `references/macos-window-management.md` + `references/macos-menu-bar.md` | Build AppKit + SwiftUI views, Liquid Glass chrome, window management, menus |
| refactor | `references/macos-appkit.md` + `references/macos-detection-rules.md` | Fix detection warnings — modernize AppKit bridges, adopt Liquid Glass, fix sandbox |
| audit | `references/macos-detection-rules.md` + `references/macos-distribution.md` | 6-area scan + Axiom deep analysis + distribution readiness |
| research | `references/macos-appkit.md` + `references/macos-distribution.md` | Market research + Apple platform research for macOS |

### No args — Interactive menu

Present to the user:

> What would you like to do with your macOS app?
>
> 1. full     — Complete premium transformation (detects state, chains everything)
> 2. init     — Scaffold macOS target, code signing, sandbox, Sentry
> 3. create   — Build AppKit + SwiftUI views, Liquid Glass, windows, menus
> 4. refactor — Fix detection warnings, modernize AppKit, adopt Tahoe patterns
> 5. audit    — 6-area quality scan + Axiom deep analysis + distribution readiness
> 6. research — Market research + Apple macOS platform capabilities
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc(s) from `references/`
2. Follow instructions exactly — every verb starts with Step 0: Product Marketing Context
3. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with macOS-augmented context
4. Reference Axiom skills throughout: `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref`, `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass`, `npx skills use CharlesWiltgen/Axiom@axiom-uikit-bridging`, `npx skills use CharlesWiltgen/Axiom@axiom-app-store-submission`, `npx skills use CharlesWiltgen/Axiom@axiom-shipping`

### Key References

- `references/macos-appkit.md` — AppKit + SwiftUI interop, Liquid Glass, scene bridging
- `references/macos-window-management.md` — NSWindow, NSSplitView, WindowGroup, MenuBarExtra
- `references/macos-distribution.md` — App Store, direct distribution, notarization, Sparkle
- `references/macos-menu-bar.md` — Menus, keyboard shortcuts, MenuBarExtra, Services
- `references/macos-detection-rules.md` — 6 detection areas for project state classification
- `references/macos-init.md` — Scaffold, signing, sandbox, Sentry, CLAUDE.md
