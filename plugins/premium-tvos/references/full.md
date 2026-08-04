# tvOS Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Xcode with tvOS 26 SDK
- Apple TV simulator or device for testing
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)
- **Axiom plugin installed** (for deep platform analysis)

## Step 1: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`. This gathers:
1. **App name** and category
2. **Content type** — streaming, games, fitness, education, utility
3. **Target audience + personas**
4. **Competitive landscape** on Apple TV
5. **Differentiation**
6. **Brand voice**

The context file feeds every subsequent phase.

## Step 2: Research

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (research mode) with app context. This:
- Researches competitor tvOS apps
- Identifies 10-foot UI patterns for the category
- Gathers content delivery benchmarks
- Saves results to `.premium/research/`

## Step 3: Full Detection

Run detection for ALL areas using `references/tvos-detection-rules.md`.

Present the full status matrix:
```
Project Status for {App Name}
═════════════════════════════

  focus-engine:    ✗ No focusable views configured
  navigation:      ✗ No TabView or shelf patterns
  remote-input:    ✗ No Siri Remote gesture handlers
  top-shelf:       ✗ No Top Shelf extension
  typography:      ✗ System font at default sizes
  accessibility:   ⚠ Needs VoiceOver focus audit
  liquid-glass:    ✗ No Liquid Glass adoption

Plan:
  1. init       → scaffold tvOS target, Top Shelf, SPM deps, Sentry
  2. create     → focus engine, shelves, playback, Top Shelf
  3. refactor   → fix focus issues, remote input, 10-foot violations
  4. growth     → CRO sequence (if monetized)
  5. humanize   → anti-AI quality makeover
  6. screenshots → App Store screenshot capture
  7. audit      → final verification (7-area scan + HIG compliance)

Proceed? [yes / adjust plan]
```

## Step 4: Init

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `tuist generate && tuist build` succeeds before continuing.

## Step 5: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (create mode) for all `✗ missing` creative elements.

Build focus-aware screens, horizontal shelves, Top Shelf, playback views.

**Gate:** User reviews output on Apple TV simulator.

## Step 6: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Growth

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) for CRO sequence.

**Skip if:** The tvOS app is a companion to an iOS app that handles all monetization. tvOS apps that are pure content players or remote displays typically don't need their own growth flows.

Run growth only if:
- tvOS app has its own subscription or purchase flow
- tvOS app is standalone (not a companion)
- User explicitly requests growth optimization

## Step 8: Humanize

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available.

tvOS-specific humanize rules:
- Copy must be readable at 10-foot distance — short, punchy, no walls of text
- Button labels must be action-oriented and fit focus highlight boxes
- Error messages should suggest remote-friendly actions

## Step 9: Screenshots

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (screenshots mode) for App Store screenshot capture and upload.

tvOS screenshot requirements:
- 1920x1080 or 3840x2160 dimensions
- Show focus state on primary content
- Include Top Shelf appearance
- Capture landscape orientation only

## Step 10: Audit

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (audit mode) for final verification.

Present final report with:
- What was done in this session
- Areas still needing attention (if any)
- Quality scores per area
- HIG compliance status

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
