---
name: premium-tvos
description: "Use when building or improving a tvOS 26 app — focus engine, Siri Remote, 10-foot UI, Top Shelf, Liquid Glass. Sub-commands: full, init, create, refactor, audit, research, screenshots."
---

## Plugin Root

All reference docs live in this plugin's directory, not the user's project. Derive the plugin root from the "Base directory for this skill" header shown when this skill loads — strip the `/skills/premium-tvos` suffix. Read references as: `<plugin-root>/references/<filename>.md`

## Router

Parse the user's args for a sub-command. If found, read the matching reference doc from `references/` and follow it. If no args or unrecognized, present the menu below.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete tvOS transformation — init, create, refactor, growth, humanize, screenshots, audit |
| init | `references/tvos-init.md` | Scaffold tvOS target, Top Shelf, SPM deps, Sentry |
| create | `references/tvos-focus-engine.md` + `references/tvos-navigation.md` | Build screens with focus engine, shelves, playback |
| refactor | `references/tvos-focus-engine.md` + `references/tvos-detection-rules.md` | Fix focus issues, remote input, 10-foot violations |
| audit | `references/tvos-detection-rules.md` + `references/tvos-hig.md` | Full tvOS quality scan + Axiom deep analysis |
| research | `references/tvos-hig.md` + `references/tvos-navigation.md` | Market research + Apple TV platform capabilities |
| screenshots | `references/screenshots-capture.md` | App Store screenshot capture and upload for tvOS |

### No args — Interactive menu

Present to the user:

> What would you like to do with your tvOS app?
>
> 1. full     — Complete tvOS setup (scaffold + build + quality pass)
> 2. init     — Scaffold tvOS target, Top Shelf extension, SPM deps, Sentry
> 3. create   — Build screens: focus engine, horizontal shelves, playback, Top Shelf
> 4. refactor — Fix focus management, remote input, 10-foot UI violations
> 5. audit    — tvOS quality scan: focus, navigation, typography, accessibility
> 6. research     — Market research + Apple TV platform capabilities
> 7. screenshots  — App Store screenshot capture and upload
>
> Or describe what you need and I'll suggest the right workflow.

### Execution

1. Read the matched reference doc(s) from `references/`
2. Follow instructions exactly — every verb starts with Step 0: Product Marketing Context
3. For research, delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with tvOS context
4. For Axiom deep analysis, invoke `npx skills use CharlesWiltgen/Axiom@axiom-tvos`

### Key References

- `references/tvos-focus-engine.md` — Focus engine, Siri Remote, CardButtonStyle (used by create, refactor)
- `references/tvos-navigation.md` — Shelves, TabView, Top Shelf, playback patterns (used by create, research)
- `references/tvos-hig.md` — 10-foot UI principles, typography, safe zones (used by audit, create)
- `references/tvos-detection-rules.md` — 7 detection areas for project state classification (used by audit, refactor, init)
- `references/tvos-init.md` — Scaffold, SPM deps, Sentry, build verification (used by init, full)
