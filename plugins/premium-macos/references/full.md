# macOS Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Xcode with macOS Tahoe SDK
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)
- **Axiom plugin installed** (for deep platform analysis)

## Step 1: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`. This gathers:
1. **App name** and category
2. **Target audience + personas**
3. **Distribution strategy** — App Store, direct, or both
4. **Competitive landscape**
5. **Differentiation**
6. **Brand voice**

The context file feeds every subsequent phase.

## Step 2: Research

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-macos` (research mode) with app context. This:
- Researches competitor macOS apps
- Identifies design patterns for the category
- Gathers pricing benchmarks
- Saves results to `.premium/research/`

## Step 3: Full Detection

Run detection for ALL areas using `references/macos-detection-rules.md`.

Present the full status matrix:
```
Project Status for {App Name}
═════════════════════════════

  window-management:  ✗ No WindowGroup or NSWindow found
  appkit-integration: ✗ No scene bridging configured
  menu-bar:           ✗ No .commands or keyboard shortcuts
  distribution:       ✗ No entitlements or signing
  liquid-glass:       ✗ No Liquid Glass adoption
  sandbox:            ✗ No sandbox configured

Plan:
  1. init       → scaffold, signing, sandbox, Sentry, distribution
  2. create     → AppKit + SwiftUI views, Liquid Glass, windows, menus
  3. refactor   → fix detection warnings, modernize AppKit
  4. growth     → CRO sequence
  5. humanize   → anti-AI quality makeover
  6. audit      → final verification (6-area scan + distribution readiness)

Proceed? [yes / adjust plan]
```

## Step 4: Init

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-macos` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `tuist generate && tuist build` succeeds before continuing.

## Step 5: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-macos` (create mode) for all `✗ missing` creative elements.

Build AppKit + SwiftUI views, Liquid Glass chrome, window management, menus.

**Gate:** User reviews visual output.

## Step 6: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-macos` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Growth

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) for CRO sequence.

Skips any marketing-skills steps already completed. Uses research data for personalization.

**Skip if:** The app is a utility/tool with no monetization (e.g., developer tool, internal app). Confirm with user before skipping.

## Step 8: Humanize

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available.

## Step 9: Screenshots

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode) to capture and upload App Store screenshots.

macOS-specific considerations:
- Window chrome must be visible in screenshots
- Show menu bar interactions where relevant
- Capture both light and dark mode variants
- Use the correct macOS screenshot dimensions

**Skip if:** Distribution is direct-only (no App Store).

## Step 10: Audit

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-macos` (audit mode) for final verification.

Present final report with:
- What was done in this session
- Areas still needing attention (if any)
- Quality scores per area
- Distribution readiness status

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
