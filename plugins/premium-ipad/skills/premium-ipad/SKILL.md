---
name: premium-ipad
description: "Use when building or improving an iPad app — iPadOS 26 windowing, multitasking, menu bar, pointer interaction. Sub-commands: full, audit, refactor, create. Companion to premium-ios."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/premium-ipad` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete iPad transformation — create, refactor, humanize, audit |
| audit | `references/ipad-detection-rules.md` | Scan iPad readiness across 6 areas |
| refactor | `references/ipad-windowing.md` + `references/ipad-detection-rules.md` | Fix detected iPad issues |
| create | `references/ipad-windowing.md` | Add iPad windowing, menu bar, pointer support from scratch |

### No args — Interactive menu

Present to the user:

> What would you like to do with your iPad app?
>
> 1. full     — Complete iPad transformation (detects state, chains everything)
> 2. audit    — Scan iPad readiness: windowing, menu bar, navigation, pointer, external display, drag & drop
> 3. refactor — Fix detected iPad issues (runs audit first, then applies fixes)
> 4. create   — Add iPad windowing, menu bar, and pointer support from scratch
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

#### full

1. Read `references/full.md`
2. Follow the orchestrator steps exactly — detection, create, refactor, humanize, audit

#### audit

1. Read `references/ipad-detection-rules.md`
2. Run every detection area's Primary signals (glob/grep patterns) against the project
3. Evaluate Quality signals for each area that has Primary hits
4. Classify each area as ✗ Missing / ⚠ Needs Work / ✓ Good
5. Present a summary table with status, signal counts, and recommended next steps
6. If any area is ✗ or ⚠, suggest running `refactor` or `create`

#### refactor

1. Run `audit` first to identify issues
2. Read `references/ipad-windowing.md` for implementation patterns
3. For each ⚠ area, apply the specific fix from the windowing reference
4. Re-run detection rules to confirm fixes
5. Present before/after comparison

#### create

1. Read `references/ipad-windowing.md` for full implementation patterns
2. Walk the user through each section:
   - Window lifecycle and resize support
   - Menu bar commands
   - NavigationSplitView column adaptation
   - Pointer interaction and hover effects
   - External display support
   - Drag and drop between windows
3. Generate code for each section the user confirms
4. Run `audit` at the end to verify all areas pass

### Axiom Skills

For deeper SwiftUI and HIG guidance, invoke these axiom skills:
- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-layout` — adaptive layout, size classes, geometry
- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — SwiftUI 26 API reference
- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-nav` — NavigationSplitView, NavigationStack patterns
- `npx skills use CharlesWiltgen/Axiom@axiom-hig` — Human Interface Guidelines for iPad
