# iPad Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Xcode with iPadOS 26 SDK
- iPad simulator or device for testing
- **premium-ios plugin enabled** — iPad is a companion; shared infrastructure (Tuist, MVI, StoreKit, Sentry) comes from premium-ios
- **premium-core plugin enabled** (for research/humanize/audit)

## Relationship to premium-ios

This plugin handles iPad-specific concerns only. It assumes the app already has:
- Tuist project structure (from `/premium-ios init`)
- MVI architecture (from `/premium-ios refactor`)
- Design system and tokens (from `/premium-ios create`)

If the project hasn't been through premium-ios setup, suggest running `/premium-ios full` first.

## Step 1: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `/product-marketing-context` skill. This gathers:
1. **App name** and category
2. **iPad usage context** — productivity, creative, education, media consumption
3. **Target audience** — do they use iPad as primary device or companion?
4. **Multitasking importance** — does the app benefit from Split View / Slide Over?
5. **External display use cases** — presentation mode, extended workspace

The context file feeds every subsequent phase.

## Step 2: Full Detection

Run detection for ALL areas using `references/ipad-detection-rules.md`.

Present the full status matrix:
```
iPad Readiness for {App Name}
==============================

  windowing:         * No WindowGroup resize handling
  menu-bar:          * No .commands or keyboard shortcuts
  navigation:        ! NavigationStack but no column adaptation
  pointer:           * No pointer/hover interaction
  external-display:  * No external display support
  drag-drop:         * No drag and drop between windows

Plan:
  1. create     -> windowing, menu bar, column navigation, pointer, external display, drag & drop
  2. refactor   -> fix detection warnings, adapt existing views
  3. humanize   -> anti-AI quality makeover
  4. audit      -> final verification (6-area scan)

Proceed? [yes / adjust plan]
```

## Step 3: Create

Run `/premium-ipad create` for all `*` missing items.

Build iPad-specific features:
- Window lifecycle and resize support
- Menu bar commands with keyboard shortcuts
- NavigationSplitView column adaptation
- Pointer interaction and hover effects
- External display support (if relevant to app category)
- Drag and drop between windows

**Gate:** User reviews output on iPad simulator (landscape + portrait, Split View).

## Step 4: Refactor

Run `/premium-ipad refactor` for all `!` needs-work items.

Fix issues where existing iOS views don't adapt properly to iPad:
- Hard-coded widths that break in Split View
- Missing size class adaptation
- Navigation patterns that waste iPad screen space
- Touch-only interactions that should support pointer

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 5: Humanize

Invoke `/premium-core reasoning makeover` for a full anti-AI quality pass. Falls back to `/premium-core humanize` if makeover is not available.

iPad-specific humanize rules:
- Copy should leverage available screen space — no cramped phone-style layouts
- Button labels can be more descriptive than phone (more room)
- Error messages can include more context on iPad
- Keyboard shortcut discoverability in menus

## Step 6: Audit

Run `/premium-ipad audit` for final verification.

Present final report with:
- What was done in this session
- Areas still needing attention (if any)
- Quality scores per area
- iPad HIG compliance status

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as check and be skipped
- The orchestrator effectively resumes from where things stand
