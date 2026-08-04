# Android Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Android Studio installed with Gradle 8.5+
- JDK 17+
- Tuist CLI installed (`tuist version`) — install via `curl -Ls https://install.tuist.io | bash`
- Bedrock Image MCP configured (for Bedrock asset generation)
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

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (research mode) with app context. This:
- Runs competitor analysis
- Researches design patterns for the category
- Gathers pricing benchmarks
- Saves results to `.premium/research/`

If research providers are unavailable, state: "Proceeding without market research — recommendations will be generic."

## Step 3: Full Detection

Run detection for ALL areas using `references/detection-rules.md`. Cache results to `.premium/detection/status.json`.

The creative phases should share one recorded design direction. Do not let theme, motion, icons, and paywall drift into separate tastes.

Present the full status matrix:
```
Project Status for {App Name}
═════════════════════════════

  infra:                ✗ No Tuist plugin or version catalog
  architecture:         ⚠ MVVM in 4 screens
  design-tokens:        ✗ Default purple theme
  typography:           ✗ Default Roboto
  animations:           ✗ No premium animations
  icons:                ⚠ Material Icons for bottom nav
  copy:                 ⚠ 8 AI-isms detected
  monetization:         ✗ No Play Billing
  security:             ✓ No issues
  project-config:       ⚠ CLAUDE.md missing build commands
  components:           ✗ No shared Compose components
  platform-integration: ✗ No shortcuts, widgets, or deep links
  observability:        ✗ No Sentry or analytics configured
  notifications:        ✗ No FCM or notification channels

Plan:
  1. init       → infra, project-config, design scaffold, monetization scaffold
  2. configure  → (nothing needed)
  3. refactor   → architecture (MVVM→Orbit MVI), icons, copy
  4. create     → design system, animations, typography, icons, paywall, components, platform-integration
  5. configure  → observability (Sentry + analytics)
  5.5 notify   → notifications (FCM, channels, permission flow)
  6. growth     → full CRO sequence
  7. humanize   → fix 8 AI-isms
  8. screenshots → Play Store screenshot capture
  9. audit      → final verification

Proceed? [yes / adjust plan]
```

## Step 4: Init

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `./gradlew build` succeeds before continuing.

## Step 5: Configure

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (configure mode) for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

## Step 5.5: Notifications

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (notifications mode) to set up push and local notification infrastructure.

- Brainstorm notification provider and channel strategy with user
- Implement notification helper, permission flow, and scheduling
- Skip if notifications are already fully configured (channels created, permissions handled, provider wired)

**Gate:** Verify build still succeeds.

## Step 6: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode) for all `✗ missing` creative elements.

This is the longest step — design system, animations, typography, icons, paywall. The create workflow should record one `android-design-direction` and reuse it across all creative outputs.

**Gate:** User reviews recorded design direction, what stays native/plain, and visual output.

## Step 8: Growth

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) for CRO sequence.

Skips any marketing-skills steps already completed. Uses research data for personalization.

## Step 9: Reasoning Makeover

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for comprehensive anti-AI quality pass across all categories. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if reasoning makeover unavailable.

## Step 10: Screenshots

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode) to capture and upload Play Store screenshots.

Reference `${CLAUDE_PLUGIN_ROOT}/references/screenshots-capture.md` for the full workflow:
- Add Compose screenshot tests for key screens
- Run `./gradlew testDebugUnitTest --tests "*.screenshots.*"` to capture
- Composite with device frames if needed
- Upload via `fastlane supply`

**Skip if:** Screenshots were already captured in a previous session or via the paywall orchestrator.

## Step 11: Audit

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (audit mode) for final verification.

Present final report with:
- What was done in this session
- Design direction recorded and reused
- Areas still needing attention (if any)
- Quality scores per area
- Competitive comparison (if research available)

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
