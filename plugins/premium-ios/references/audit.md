# iOS Audit

Platform-specific quality audit for iOS projects. Combines detection-based assessment with deep Axiom agent analysis, CRO validation, and cross-platform checks.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. The audit uses this context to:
- **Validate paywall** against target personas and objections
- **Score onboarding** against persona aha moments
- **Audit copy** against brand voice and customer language
- **Assess pricing** against competitive landscape

Do not proceed without this file.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit architecture` → MVI pattern compliance only
- `audit design` → design token + component consistency only
- `audit typography` → type scale completeness + Dynamic Type only
- `audit build` → Tuist build verification only
- `audit monetization` → StoreKit configuration only
- `audit security` → security + privacy only
- `audit performance` → performance + energy only
- `audit accessibility` → VoiceOver + Dynamic Type + contrast only
- `audit observability` → Sentry setup + silent failures + breadcrumbs only
- `audit cro` → paywall + onboarding + churn + analytics only
- `audit` (no arg) → run everything

## Step 2: Run Detection

Scan all areas using `references/detection-rules.md`. This gives the baseline ✗/⚠/✓ status for every area.

### Load Shared Anti-AI Rules
Before running platform-specific detection, load `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run universal detection commands alongside iOS-specific checks.

## Step 3: iOS-Specific Deep Checks

Beyond detection signals, run deeper iOS-specific audits:

### Architecture Audit
- Count features with full MVI 4-file pattern vs partial
- Check for logic leaks in view bodies
- Verify Factory DI wiring consistency
- Check for `@StateObject` remnants (pre-MVI)
- Verify Container files wire Model + Intent + View correctly

### Design Token Audit
- Count hardcoded colors remaining in views
- Count system color references that should be tokens
- Verify dark mode coverage (all token pairs defined)
- Check ThemeProvider wraps app root

### Typography Audit
- Verify custom font files registered in `UIAppFonts`
- Count `Font.system` remnants vs typography token usage
- Check type scale completeness: heading, subheading, body, bodyBold, caption, footnote
- Verify Dynamic Type support — `@ScaledMetric`, `DynamicTypeSize` adaptation
- Check minimum text sizes meet WCAG AA (11pt)
- Verify no text truncation at largest accessibility sizes

### Component Audit
- Count stock SwiftUI controls vs design-system components
- Check `PremiumButton` adoption (primary actions should use it)
- Check `PremiumCard` adoption (content cards should use it)
- Check `PremiumTextField` adoption (form inputs should use it)
- Verify `ToastManager` used instead of `alert()` for transient feedback
- Check component theming — all components reference tokens, not raw colors

### Generic Native AI UI Audit
- Flag glass/material overuse across major surfaces
- Flag card gallery layouts where native grouped layouts would be clearer
- Flag dashboard metric tiles on apps that are not dashboard-led
- Flag decorative empty states that do not guide users to first value
- Flag celebratory motion, particles, or glow used as default decoration
- Ask whether the app still feels intentional if decorative effects are removed

### Animation Audit
- Count interactive elements without micro-interactions
- Check for stock `.animation(.default)` remaining
- Verify reduced-motion support (`accessibilityReduceMotion`)
- Check haptic feedback pairing on key interactions

### Icon Audit
- Count SF Symbols in navigation positions
- Verify custom icon set completeness
- Check SF Symbol rendering modes (hierarchical/palette where appropriate)
- Check no emojis in UI

### Monetization Audit
- `.storekit` products configured and valid
- `StoreManager` handles all cases (purchase, restore, error)
- Paywall triggers at correct gates
- Entitlements checked before gated features
- `Transaction.updates` listener active on launch
- Receipt validation in place

### iOS 26 Modernization Audit

Using `references/ios26-modernization.md`, check for:
- **Deprecated patterns remaining:** `@StateObject`, `ObservableObject`, `@EnvironmentObject`, `@Published`
- **UIKit bridges with SwiftUI replacements:** WKWebView wrappers, UITextView bridges
- **Plist violations:** `UIRequiresFullscreen` present
- **Liquid Glass conflicts:** `presentationBackground` on sheets, extra toolbar backgrounds
- **Old animation patterns:** Manual `animatableData`, `AnimatablePair`
- **Old localization:** `.strings`/`.stringsdict` files (should be String Catalogs)
- **Old persistence:** Core Data (`NSPersistentContainer`, `NSManagedObject`)
- **Old concurrency:** `DispatchQueue.main.async/sync`
- **Missed iOS 26 opportunities:** deliberate Liquid Glass usage where it improves hierarchy, toolbar morphing where it clarifies navigation, `.searchToolbarBehavior(.minimize)` where search is primary

Count total deprecated instances and iOS 26 adoption score.

### Platform Integration Audit

- **App Intents:** Count features with App Intents vs features that should have them
- **AppShortcutsProvider:** Present with phrases? Covers key user flows?
- **Widgets:** Timeline provider configured, refresh strategy appropriate
- **Live Activities:** Used for real-time state (if applicable)
- **Deep Links:** `.onOpenURL` handler present, covers main screens
- **Spotlight:** `CSSearchableItem` or `NSUserActivity` indexing content

## Step 4: CRO & Growth Audit

Using `.agents/product-marketing-context.md` as the reference:

### Paywall Audit

Invoke `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` in audit mode:
- Value-before-ask principle followed?
- Trigger points match persona journey?
- Top 3 objections from context file addressed in paywall copy?
- Social proof present and credible?
- Feature comparison aligns with differentiation points?

Invoke `npx skills use coreyhaines31/marketingskills@pricing-strategy` to validate:
- Tier structure follows Good-Better-Best?
- Pricing anchored to competitor research?
- Introductory offer configured?

### Onboarding Audit

Invoke `npx skills use coreyhaines31/marketingskills@onboarding-cro` in audit mode:
- First-run experience maps to persona aha moments?
- Permission requests use benefit framing?
- Time-to-value minimized?
- Empty states guide to first action?
- Activation metric defined and tracked?

### Churn Prevention Audit

Invoke `npx skills use coreyhaines31/marketingskills@churn-prevention` in audit mode:
- Cancel flow exists with survey + save offers?
- Involuntary churn prevention (dunning, payment recovery)?
- Win-back flow configured?

### Analytics Audit

Invoke `npx skills use coreyhaines31/marketingskills@analytics-tracking` in audit mode:
- Key conversion events tracked (signup → activation → purchase)?
- Onboarding funnel events present?
- Paywall view → purchase funnel tracked?
- Event naming follows object-action convention?
- Privacy compliance (ATT, consent)?

### Copy Audit

Invoke `npx skills use coreyhaines31/marketingskills@copy-editing` to sweep all user-facing copy:
- Brand voice matches context file?
- Customer language used (not internal jargon)?
- Benefits over features in value propositions?
- No AI-isms (delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) for fixes)

## Step 5: Axiom Agent Audits

Launch Axiom auditor agents **in parallel** for deep platform analysis. Each agent scans the full codebase autonomously.

### Required agents (always run):

| Agent | What it checks |
|-------|---------------|
| `axiom:concurrency-auditor` | Swift 6 strict concurrency, `@MainActor`, `Sendable`, data races |
| `axiom:accessibility-auditor` | VoiceOver, Dynamic Type, color contrast, touch targets, WCAG |
| `axiom:memory-auditor` | Retain cycles, timer leaks, observer leaks, closure captures |
| `axiom:security-privacy-scanner` | API keys in code, insecure storage, Privacy Manifests, ATS |
| `axiom:swiftui-architecture-auditor` | Logic in views, async boundary violations, property wrapper misuse |
| `axiom:swiftui-performance-analyzer` | Expensive view bodies, unnecessary updates, missing lazy loading |
| `axiom:swiftui-layout-auditor` | GeometryReader misuse, hardcoded sizes, broken adaptive layouts |

### Conditional agents (run if applicable):

| Agent | Condition | What it checks |
|-------|-----------|---------------|
| `axiom:iap-auditor` | `.storekit` file exists | Missing `transaction.finish()`, weak validation, restore issues |
| `axiom:energy-auditor` | App uses timers, location, or background tasks | Timer abuse, polling, continuous location, animation leaks |
| `axiom:testing-auditor` | Test targets exist | Flaky patterns, `sleep()` calls, shared mutable state, Swift Testing migration |
| `axiom:storage-auditor` | Uses file system or UserDefaults | Wrong directories, missing backup exclusions, file protection |
| `axiom:networking-auditor` | Network code present | Deprecated APIs, reachability checks, hardcoded IPs |
| `axiom:codable-auditor` | JSON handling present | `try?` swallowing errors, manual JSON building, date handling |
| `axiom:modernization-helper` | Deployment target allows newer APIs | `@StateObject` → `@State`, `ObservableObject` → `@Observable` |
| `axiom:liquid-glass-auditor` | iOS 26+ deployment target | Liquid Glass adoption opportunities |

### Running agents

Launch all applicable agents in parallel using the Agent tool. Collect results and merge into the report.

## Step 6: Sentry & Error Handling Audit

### 6.1 Silent Failure Scan

Launch `pr-review-toolkit:silent-failure-hunter` agent to scan the entire codebase for:
- `try?` without logging (silent error swallowing)
- Empty `catch {}` blocks
- Fallback values that mask bugs
- Network calls without error handling
- Optional chaining hiding failures

Count total silent failures found. Each is a potential untracked crash or bug.

### 6.2 Sentry SDK Coverage

Check Sentry integration completeness:
- **SDK initialized:** `grep -r "SentrySDK.start" --include="*.swift"` — must exist
- **DSN configured:** DSN present (not hardcoded in source — build config or Keychain)
- **Crash reporting:** Auto-enabled by SDK — verify not disabled
- **Performance tracing:** `tracesSampleRate` > 0
- **Session tracking:** `enableAutoSessionTracking` = true
- **MetricKit:** `enableMetricKit` = true (for background crashes)
- **Screenshots on crash:** `attachScreenshot` = true

### 6.3 Sentry Live Data (if MCP available)

If Sentry MCP is configured, pull live production data:
- `search_issues` → top unresolved issues by frequency
- `analyze_issue_with_seer` → AI root cause analysis on top crashes
- `get_issue_tag_values` → affected devices, OS versions, app versions
- Compare crash-free rate against category benchmarks

### 6.4 Breadcrumb Coverage

Check breadcrumbs are present at key points:
- `grep -r "addBreadcrumb\|SentrySDK.capture" --include="*.swift"` — count
- Navigation events covered?
- Purchase flow covered?
- Authentication flow covered?
- Error states covered?

## Step 7: Cross-Platform Checks

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (audit mode) for shared checks (copy quality, general security, general accessibility).

## Step 8: Research Comparison

If `.premium/research/` exists, add competitive context to findings:
- Design quality vs competitor ratings
- Feature parity vs competitor offerings
- Monetization completeness vs competitor implementations

## Step 9: Present Report

```
iOS Audit Report
════════════════

Architecture:     ✓ MVI + Factory across 6/6 screens
Design Tokens:    ⚠ 3 views still use hardcoded colors
  → HomeHeader.swift:12, SettingsRow.swift:45, ProfileBadge.swift:8
Typography:       ✓ Inter font, full type scale, Dynamic Type supported
Components:       ⚠ 4 stock Button controls should use PremiumButton
  → SettingsView.swift:23, ProfileView.swift:67, ...
Animations:       ⚠ 2 buttons missing micro-interactions
  → SaveButton (no feedback), DeleteButton (no shake)
Icons:            ✓ Custom set, SF Symbols for system only
Copy:             ✗ 6 AI-isms detected
  → Run npx skills use feeling-mindful/feeling-mindful-plugins@premium-core (humanize mode)
Monetization:     ✓ StoreKit 2 complete
Build:            ✓ tuist build succeeds (0 warnings)
Security:         ✓ Keychain, ATS enabled, no hardcoded keys

iOS 26 Modernization:
  Deprecated:     ⚠ 4 @StateObject, 2 @ObservableObject remaining
  Liquid Glass:   ✓ Adopted, no presentationBackground conflicts
  Toolbars:       ✓ Per-view toolbars, morphing enabled
  Localization:   ⚠ 2 .strings files not migrated to String Catalogs
  Concurrency:    ✓ Swift 6 strict, no DispatchQueue.main usage

Platform Integration:
  App Intents:    ⚠ 2/5 features have intents (missing: search, favorite, share)
  Widgets:        ✗ No widget target
  Deep Links:     ✓ All major screens reachable
  Spotlight:      ⚠ Content not indexed

Error Handling & Sentry:
  Silent Failures: ⚠ 7 try? without logging, 2 empty catch blocks
    → Run npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (refactor mode, Step 12: Error Handling)
  SDK Setup:       ✓ SentrySDK initialized, tracing enabled
  Breadcrumbs:     ⚠ Missing on purchase flow and deep link handling
  Live Issues:     ⚠ 3 unresolved crashes (Seer analysis attached)

Axiom Deep Analysis:
  Concurrency:    ⚠ 2 warnings
    → FeatureIntent.swift:34 — missing @MainActor
    → NetworkService.swift:67 — Sendable conformance
  Accessibility:  ⚠ 3 touch targets below 44pt minimum
  Memory:         ✓ No retain cycles detected
  Performance:    ⚠ 1 expensive view body (DashboardView)
  Layout:         ✓ Adaptive layouts correct
  Architecture:   ✓ No logic leaks in views
  Security:       ✓ Privacy manifest complete
  Liquid Glass:   ✓ Adoption complete

Overall: 8/14 passing, 5 warnings, 1 failing

Recommendations:
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (refactor mode: design-tokens)  → fix 3 hardcoded colors
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (refactor mode: components)     → upgrade 4 stock buttons
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (refactor mode: animations)     → add 2 micro-interactions
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (refactor mode: ios26-modernization)  → migrate 6 deprecated patterns
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (create mode: widgets)          → add widget target
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios (create mode: app-intents)      → add 3 missing intents
  npx skills use feeling-mindful/feeling-mindful-plugins@premium-core (humanize mode)                          → fix 6 AI-isms
```

## Step 10: Makeover Mode (when invoked via reasoning makeover)

If this audit was invoked through `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode):
1. Auto-fix all findings per the shared detection rules' auto-fix behavior
2. Consult marketing-skills for UX-affecting changes (onboarding, paywall, pricing)
3. Record all findings and fixes in thinking-graph
4. Re-scan to verify fixes
5. Present makeover report (see `premium-core/references/makeover.md`)
