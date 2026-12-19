# iOS Full Orchestrator

Smart orchestrator that chains all verb skills with detection. Skips what's done, personalizes with research, gates on user approval.

## Prerequisites

Before starting, verify:
- Tuist installed (`tuist version`) — if not, run `setup.sh`
- Xcode with valid development team, iOS 26 SDK
- AWS profile configured (`aws sts get-caller-identity --profile <your-profile>`) — see `references/aws-setup.md`
- Bedrock Image MCP configured (for Bedrock asset generation)
- IAM MCP configured (for team access management)
- **marketing-skills plugin enabled** (for growth phase)
- **premium-core plugin enabled** (for research/growth/humanize/audit)
- **Axiom plugin installed** (for deep platform analysis)

## Step 1: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`. This gathers:
1. **App name** — what's the product called?
2. **Category** — what space is it in?
3. **Description** — one sentence: what does it do?
4. **Target audience + personas** — who uses it?
5. **Competitive landscape** — who are we up against?
6. **Differentiation** — what makes this different?
7. **Brand voice** — how should the app sound?
8. **Goal** — new project or upgrading existing?

The context file feeds every subsequent phase — research, create, refactor, growth, audit.

## Step 2: Research

If `.premium/research/` doesn't exist with recent results:

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (research mode) with app context. This:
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

  infra:              ✗ No Tuist project
  architecture:       ⚠ MVVM in 4 screens
  design-tokens:      ✗ System colors only
  components:         ✗ No design-system components
  typography:         ✗ System font
  animations:         ✗ No premium animations
  icons:              ⚠ SF Symbols for tab bar
  copy:               ⚠ 8 AI-isms detected
  monetization:       ✗ No StoreKit config
  notifications:      ✗ No notification setup
  security:           ✓ No issues
  observability:       ✗ No Sentry SDK, no error tracking
  project-config:      ⚠ CLAUDE.md missing build commands and architecture
  ios26-modernization: ⚠ 12 deprecated patterns (StateObject, ObservableObject...)
  platform-integration: ✗ No App Intents, no widgets, no deep links

Plan:
  1. init          → infra, design scaffold, monetization scaffold, AWS setup
  2. configure     → (nothing needed)
  2.5 notifications → push/local notification architecture
  3. refactor      → architecture, tokens, typography, components, security, iOS 26 migration
  4. create        → design system, animations, typography, icons, paywall, App Intents, widgets
  5. growth        → full CRO sequence
  6. humanize      → fix 8 AI-isms
  7. screenshots   → App Store screenshot capture
  8. audit         → final verification (14-area scan + Axiom deep analysis)

Proceed? [yes / adjust plan]
```

## Step 4: Init

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (init mode) for all `✗ missing` infrastructure items.

**Gate:** Verify `tuist generate && tuist build` succeeds before continuing.

## Step 5: Configure

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (configure mode) for any `⚠ needs-work` configuration items.

**Gate:** Verify build still succeeds.

## Step 5.5: Notifications

If the app needs push or local notifications (detected in Step 3 or requested by user):

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (notifications mode) to brainstorm provider, local notification patterns, and rich push architecture, then implement the notification system.

Skip if:
- App has no notification requirements
- `NotificationManager` already exists and is fully configured

**Gate:** Local notification fires on simulator. Permission flow works correctly.

## Step 6: Refactor

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (refactor mode) for all `⚠ needs-work` code items.

**Gate:** User reviews refactored code. Verify build succeeds.

## Step 7: Create

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode) for all `✗ missing` creative elements.

This is the longest step — design system, animations, typography, icons, paywall. The create workflow should reuse the recorded visual strategy and per-screen native/custom chrome decisions instead of re-deciding taste screen by screen.

**Gate:** User reviews recorded strategy decisions, what stays native/plain, and visual output.

## Step 8: Growth

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) for CRO sequence.

Skips any marketing-skills steps already completed. Uses research data for personalization.

## Step 9: Humanize

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for a full anti-AI quality pass — covers copy humanization plus code structure, architecture, error handling, testing, naming, comments, dependencies, and UI pattern detection. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if makeover is not available.

## Step 10: Screenshots

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode) to capture and upload App Store screenshots.

This uses `references/screenshots-capture.md` for the full fastlane snapshot workflow:
- Configure Snapfile with devices and languages
- Add screenshot UI tests for key screens
- Run `fastlane snapshot` to capture
- Composite with device frames if needed
- Upload via `fastlane deliver`

**Skip if:** Screenshots were already captured in a previous session or via the paywall orchestrator.

## Step 11: Audit

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (audit mode) for final verification.

Present final report with:
- What was done in this session
- Strategy decisions recorded and reused
- Areas still needing attention (if any)
- Quality scores per area
- Competitive comparison (if research available)

## Resume Capability

If the user stops mid-flow and returns later:
- Detection checks actual project state, not a progress log
- Already-completed items will show as ✓ and be skipped
- The orchestrator effectively resumes from where things stand
