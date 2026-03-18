---
name: premium-android-full
description: Use when doing a complete premium Android transformation. Smart orchestrator that detects project state, runs research, and chains init/configure/refactor/create/growth/humanize/audit — skipping what's already done. Triggers on 'premium Android full', 'transform my Android app', 'full premium setup', 'make my Android app premium'
---

# Android Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Android Studio installed with Gradle 8.5+
- JDK 17+
- Tuist CLI installed (`tuist version`) — install via `curl -Ls https://install.tuist.io | bash`
- nova-canvas MCP configured (for Bedrock asset generation)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)

## Step 1: App Context

Ask the user:
1. **App name** — what's the product called?
2. **Category** — what space is it in?
3. **Description** — one sentence: what does it do?
4. **Goal** — new project or upgrading existing?

## Step 2: Research

If `.premium/research/` doesn't exist with recent results:

Invoke `/premium-android-research` with app context. This:
- Runs competitor analysis
- Researches design patterns for the category
- Gathers pricing benchmarks
- Saves results to `.premium/research/`

If research providers are unavailable, state: "Proceeding without market research — recommendations will be generic."

## Step 3: Full Detection

Run detection for ALL areas using `references/detection-rules.md`. Cache results to `.premium/detection/status.json`.

Present the full status matrix:
```
Project Status for {App Name}
═════════════════════════════

  infra:         ✗ No Tuist plugin or version catalog
  architecture:  ⚠ MVVM in 4 screens
  design-tokens: ✗ Default purple theme
  typography:    ✗ Default Roboto
  animations:    ✗ No premium animations
  icons:         ⚠ Material Icons for bottom nav
  copy:          ⚠ 8 AI-isms detected
  monetization:  ✗ No Play Billing
  security:      ✓ No issues

Plan:
  1. init       → infra, design scaffold, monetization scaffold
  2. configure  → (nothing needed)
  3. refactor   → architecture (MVVM→Orbit MVI), icons, copy
  4. create     → design system, animations, typography, icons, paywall
  5. growth     → full CRO sequence
  6. humanize   → fix 8 AI-isms
  7. audit      → final verification

Proceed? [yes / adjust plan]
```

## Step 4: Init

Invoke `/premium-android-init` for all `✗ missing` infrastructure items.

**Gate:** Verify `./gradlew build` succeeds before continuing.

## Step 5: Configure

Invoke `/premium-android-configure` for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

## Step 5.5: Notifications

Invoke `/premium-android-notifications` to set up push and local notification infrastructure.

- Brainstorm notification provider and channel strategy with user
- Implement notification helper, permission flow, and scheduling
- Skip if notifications are already fully configured (channels created, permissions handled, provider wired)

**Gate:** Verify build still succeeds.

## Step 6: Refactor

Invoke `/premium-android-refactor` for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Create

Invoke `/premium-android-create` for all `✗ missing` creative elements.

This is the longest step — design system, animations, typography, icons, paywall.

**Gate:** User reviews design choices and visual output.

## Step 8: Growth

Invoke `/premium-growth` for CRO sequence.

Skips any marketing-skills steps already completed. Uses research data for personalization.

## Step 9: Humanize

Invoke `/premium-humanize` to audit and fix all copy.

## Step 10: Audit

Invoke `/premium-android-audit` for final verification.

Present final report with:
- What was done in this session
- Areas still needing attention (if any)
- Quality scores per area
- Competitive comparison (if research available)

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
