# watchOS Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- iOS companion project exists and builds (watchOS target requires an iOS host)
- Xcode with valid development team, watchOS 11+ SDK
- **premium-ios plugin enabled** (companion app management)
- **premium-core plugin enabled** (for research/growth/humanize/audit)
- **marketing-skills plugin enabled** (for growth phase)
- **Axiom plugin installed** (for deep platform analysis)

## Step 1: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`. This gathers:
1. **App name** — what's the product called?
2. **Category** — what space is it in? (fitness, health, productivity, etc.)
3. **Description** — one sentence: what does it do?
4. **Target audience + personas** — who uses it?
5. **Competitive landscape** — who are we up against?
6. **Differentiation** — what makes this different?
7. **Brand voice** — how should the app sound?
8. **Goal** — new watch app or upgrading existing?

The context file feeds every subsequent phase — research, create, refactor, growth, audit.

## Step 2: Research

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (research mode) with app context. This:
- Runs competitor watch app analysis
- Researches complication patterns for the category
- Gathers watch-specific UX differentiators
- Analyzes pricing for watch-only vs companion models
- Saves results to `.premium/research/`

If research providers are unavailable, state: "Proceeding without market research — recommendations will be generic."

## Step 3: Full Detection

Run detection for ALL 14 areas using `references/detection-rules.md`. Cache results to `.premium/detection/watch-status.json`.

Present the full status matrix:
```
Watch Project Status for {App Name}
════════════════════════════════════

  infra:              ✗ No watchOS target
  project-config:     ⚠ CLAUDE.md missing watch commands
  architecture:       ✗ No watch architecture
  design-tokens:      ✗ No watch color system
  typography:         ✗ Default system font
  complications:      ✗ No complications
  glanceability:      ✗ No watch screens yet
  haptics:            ✗ No haptic feedback
  connectivity:       ✗ No WatchConnectivity
  icons:              ✗ No watch app icon
  copy:               ✗ No watch copy
  monetization:       ✗ No entitlement sync
  security:           ✓ No issues
  notifications:      ✗ No watch notifications

Plan:
  1. init          → watchOS target, WCSession, extension scaffold
  2. configure     → signing, capabilities, complication families
  3. refactor      → architecture, battery, connectivity optimization
  4. create        → design tokens, complications, glance layouts, haptics
  5. growth        → CRO sequence (skip if companion handles)
  6. humanize      → fix watch copy
  7. audit         → 14-area final scan

Proceed? [yes / adjust plan]
```

## Step 4: Init

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify watchOS target builds on simulator before continuing.

## Step 5: Configure

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (configure mode) for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

## Step 6: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (create mode) for all `✗ missing` creative elements.

This includes: design tokens, complication templates, glance layouts, haptic map, navigation structure. Load `references/design-patterns.md` for category-specific guidance.

**Gate:** User reviews design output.

## Step 8: Growth

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) for CRO sequence.

**Skip if:** The companion iOS app already handles all monetization and growth. Watch apps that are pure utility extensions of the iOS app typically don't need their own growth flows.

Run growth only if:
- Watch app has independent value proposition
- Watch app has its own onboarding
- Watch is a standalone purchase

## Step 9: Reasoning Makeover

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for comprehensive anti-AI quality pass.

Watch-specific humanize rules:
- Max 20 characters per label
- Action buttons: 1–2 words only
- No filler words ("just", "simply", "easily")
- Metric labels: abbreviate units (km, cal, bpm, min)

## Step 10: Audit

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (audit mode) for final verification.

Present final report with:
- What was done in this session
- 14-area ✗/⚠/✓ matrix (before and after)
- Watch-specific quality checks (glanceability, interaction budget, haptic map)
- Areas still needing attention (if any)
- Competitive comparison (if research available)
- Axiom deep analysis suggestions where applicable

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
