# iOS Refactor

Detect and fix code-level issues. Detection-first: only refactors what needs work.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. This file informs refactoring decisions:
- **Architecture priorities** → which features matter most to personas
- **Paywall refactoring** → objection handling, value prop alignment
- **Copy refactoring** → customer language, brand voice
- **Analytics refactoring** → key conversion events to track

Do not proceed without this file.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Also load the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run these alongside platform-specific checks. If external signal sources are available (vibe-check-mcp, Factory Droids), query them in parallel — see `premium-core/references/shared/vibe-check-integration.md` and `premium-core/references/shared/factory-integration.md`.

Present findings with specifics:
```
Refactoring opportunities:

  architecture:  ⚠ MVVM detected in 4 screens, MVI recommended
    - HomeView uses @StateObject HomeViewModel
    - SettingsView uses @ObservableObject
    - ProfileView has logic in view body
    - SessionView uses @StateObject

  design-tokens: ⚠ 12 hardcoded colors found
    - HomeView.swift:23  Color(hex: "#4A90D9")
    - CardView.swift:8   Color.blue.opacity(0.3)

  typography:    ⚠ Inconsistent font usage (Font.system + Font.custom mixed)
    - 8 views use Font.system, 3 use Font.custom

  animations:    ⚠ Stock curves, no micro-interactions

  icons:         ⚠ 8 SF Symbols used for primary navigation

  components:    ⚠ Stock SwiftUI controls, no design-system components

  monetization:  ⚠ StoreKit configured but missing restore/error handling

  security:      ⚠ API key in Config.swift, no Keychain usage

  copy:          ⚠ 6 AI-isms detected (delegate to premium-humanize)

Refactor all? Or pick areas: [architecture, design-tokens, typography, animations, icons, components, monetization, security, copy]
```

## Step 1.5: Infrastructure & Tooling

### Tuist Migration

If project uses raw `.xcodeproj` or SPM-only (no Tuist):

Invoke `npx skills use tuist/tuist@migrating-to-tuist-generated-projects` for migration workflow:
1. Scan existing project structure (targets, schemes, dependencies, build settings)
2. Create `Project.swift` and `Tuist/Package.swift` from existing configuration
3. Map external dependencies (SPM packages → Tuist Package.swift)
4. Migrate build settings, Info.plist, entitlements
5. Run `tuist generate && tuist build` — verify parity with old project
6. Delete old `.xcodeproj` once Tuist generates successfully

**This is a prerequisite for all other refactoring** — Tuist manages the project from this point forward.

### Skill Discovery & Installation

Scan the codebase to identify domains, then install relevant skills using `find-skills`:

1. **Detect codebase domains:**
   - Check for Swift/SwiftUI (→ `swift-best-practices`, `ios-development`)
   - Check for Tuist (→ `using-tuist-generated-projects`, `npx skills use tuist/tuist@migrating-to-tuist-generated-projects`)
   - Check for Sentry (→ `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk`, `npx skills use getsentry/sentry-for-ai@sentry-cli`)
   - Check for StoreKit (→ `npx skills use CharlesWiltgen/Axiom@axiom-in-app-purchases`)
   - Check for tests (→ `npx skills use CharlesWiltgen/Axiom@axiom-ios-testing`, `npx skills use CharlesWiltgen/Axiom@axiom-swift-testing`)

2. **Install CLAUDE.md skills:**
   ```bash
   npx skills find "CLAUDE.md"
   ```
   Recommended: `samhvw8/dot-claude@claude-md-architect` (92 installs) — generates/improves CLAUDE.md
   Also: `alirezarezvani/claude-code-skill-factory@claude-md-enhancer` — enhances existing CLAUDE.md

3. **Install config sync skills:**
   ```bash
   npx skills find "sync configs cursor copilot"
   ```
   Recommended: `phrazzld/claude-config@sync-configs` (23 installs) — syncs CLAUDE.md to Cursor rules, Copilot instructions, Gemini context
   Also: `krzysztofsurdy/code-virtuoso@agentic-rules-writer` (21 installs) — generates rules for multiple AI assistants

4. **Install iOS-specific skills:**
   ```bash
   npx skills find "iOS Swift best practices"
   ```
   Recommended: `secondsky/claude-skills@swift-best-practices` (73 installs)

5. **Install codebase-specific skills** based on detected frameworks:
   ```bash
   npx skills find "{detected-framework}"
   ```

Use `npx skills add <owner/repo@skill> -g -y` to install. Don't assume any skill is already installed — always check first.

## Step 2: Architecture Refactor

If `architecture` is ⚠:

**MVI is the required pattern.** MVVM, MVC, and unstructured architectures must be migrated.

### 2.1 Evaluate Current State

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-architecture` for architecture pattern guidance. Use thinking-graph MCP to plan the migration:
- How many screens/features need migration?
- What's the current DI approach? (if not Factory, migrate to Factory)
- Are there shared services that need extraction?
- Count: `@StateObject` + `@ObservableObject` instances (all must go)

### 2.2 Set Up Factory DI

If Factory not yet configured:
- Add Factory to Tuist `Package.swift` dependencies
- Create `Container+Extensions.swift` for dependency registration
- Register existing services
- Replace any `init()` injection with `@Injected` property wrappers

### 2.3 Migrate Each Feature to MVI

For each feature, create the 4-file structure per `references/mvi-pattern.md`:

```
Feature/
├── FeatureModel.swift      # @Observable state (migrate from ViewModel)
├── FeatureIntent.swift     # Actions + @Injected services
├── FeatureView.swift       # Pure SwiftUI (remove logic from view)
└── FeatureContainer.swift  # Wiring
```

Migration per screen:
1. Extract state from ViewModel → `Model.swift` (`@Observable`)
2. Extract actions/business logic → `Intent.swift` (with `@Injected` services)
3. Simplify View to pure rendering
4. Create Container to wire Model + Intent + View

### 2.4 Concurrency Modernization

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-concurrency` to fix Swift 6 concurrency issues during migration:
- Add `@MainActor` to Models that drive UI
- Ensure `Sendable` conformance for types crossing isolation boundaries
- Replace `DispatchQueue.main.async` with `@MainActor` isolation
- Fix data race warnings surfaced by strict concurrency checking

### 2.5 Research Integration

If `.premium/research/` exists, cite industry patterns:
"MVI is the standard architecture pattern for {category} iOS apps. {N}/{total} competitors use a unidirectional data flow pattern."

## Step 3: Design Token Refactor

If `design-tokens` is ⚠:

1. Find all hardcoded colors: `grep -r "Color(\|#[0-9a-fA-F]" --include="*.swift"`
2. Map each to the nearest token from `references/native-design-tokens.md`
3. Replace inline: `Color(hex: "#4A90D9")` → `colors.primary`
4. Find system colors: `grep -r "Color\.blue\|\.primary\|\.secondary" --include="*.swift"`
5. Map to semantic tokens
6. Verify: `ThemeProvider` wraps app root

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-hig` to verify color choices align with Apple Human Interface Guidelines — semantic color usage, dark mode contrast, accessibility.

## Step 4: Typography Refactor

If `typography` is ⚠:

1. Find inconsistent font usage: `grep -r "Font\.system\|\.font(.system" --include="*.swift"`
2. Map all `Font.system` calls to typography tokens from `references/native-design-tokens.md`
3. Replace: `Font.system(size: 16, weight: .bold)` → `typography.bodyBold`
4. Find hardcoded font sizes: `grep -r "\.font(\.system(size:" --include="*.swift"`
5. Map to type scale (heading, subheading, body, caption, footnote)
6. Verify: no raw `Font.system` or `Font.custom` in views — all go through tokens

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` to verify Dynamic Type support:
- All text uses `@ScaledMetric` or `DynamicTypeSize`
- No truncation at accessibility sizes
- Minimum text size meets WCAG AA (11pt)

## Step 5: Animation Refactor

If `animations` is ⚠:

1. Find stock animations: `grep -r ".animation(.default)\|.animation(.easeInOut)" --include="*.swift"`
2. Replace with premium spring curves from `references/native-animations.md`
3. Add micro-interactions to interactive elements (buttons, cards, toggles)
4. **Complex animations** (onboarding, empty states) — queue for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode)

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-animation-ref` for animation API patterns:
- Spring parameters, custom timing curves
- `matchedGeometryEffect` for hero transitions
- Reduced-motion alternatives via `accessibilityReduceMotion`

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-haptics` to pair animations with haptic feedback:
- Button taps → `.impact(.light)`
- Success states → `.notification(.success)`
- Destructive actions → `.notification(.warning)`

## Step 6: Component Refactor

If `components` is ⚠:

1. Find stock SwiftUI controls used for primary UI:
   - `grep -r "Button {" --include="*.swift"` — plain buttons
   - `grep -r "TextField(" --include="*.swift"` — plain text fields
   - `grep -r "\.background(Color\." --include="*.swift"` — manual card styling
2. Replace with design-system components from `references/native-components.md`:
   - `Button` → `PremiumButton` (primary, secondary, destructive variants)
   - `TextField` → `PremiumTextField` (floating label, validation states)
   - Manual card styling → `PremiumCard` (elevated, outlined)
3. If design-system components don't exist yet, queue for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode)

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-layout` for adaptive layout patterns:
- Ensure components adapt across device sizes
- Verify safe area usage and Dynamic Island accommodation

## Step 7: Icon Refactor

If `icons` is ⚠:

1. Identify SF Symbols used for non-system-action purposes
2. List what needs custom replacement (tab bar, feature headers, settings)
3. **Do not generate icons here** — queue them for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode)
4. Report: "Found {N} icons needing custom replacement. Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode) to generate via Bedrock Image MCP."

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-sf-symbols` — for SF Symbols that remain (system actions), ensure:
- Correct rendering mode (monochrome, hierarchical, palette, multicolor)
- Symbol effects applied where appropriate (`.symbolEffect(.bounce)`)
- Accessibility labels set

## Step 8: Monetization Refactor

If `monetization` is ⚠:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-in-app-purchases` for StoreKit 2 patterns, then fix:

1. **Missing restore:** Add `AppStore.sync()` call accessible from settings
2. **Missing error handling:** Add `StoreKitError` and `VerificationResult` handling to `StoreManager`
3. **Missing entitlement checks:** Verify `Transaction.currentEntitlements` checked before gated features
4. **Paywall UX issues:** Fix trigger timing, add loading states, handle edge cases (no network, already subscribed)
5. **Receipt validation:** Verify `Transaction.updates` listener runs on app launch

Reference `references/storekit-config.md` for product configuration patterns.

### Paywall CRO Refactor

Invoke `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` to optimize existing paywall:
- Audit trigger points against product-marketing-context personas
- Verify value-before-ask principle (benefits shown before price)
- Check objection handling matches top 3 objections from context file
- Validate social proof elements are present and credible

Invoke `npx skills use coreyhaines31/marketingskills@pricing-strategy` to validate tier structure:
- Compare current pricing to market research data
- Verify Good-Better-Best framework applied
- Check introductory offer / trial configuration

### Churn Prevention Refactor

Invoke `npx skills use coreyhaines31/marketingskills@churn-prevention` to audit/create cancel flow:
- Cancellation survey present?
- Save offers configured (discount, pause, downgrade)?
- Involuntary churn prevention (expired payment handling, dunning)?

### Onboarding Refactor

Invoke `npx skills use coreyhaines31/marketingskills@onboarding-cro` to optimize first-run experience:
- Map current onboarding against persona aha moments from context file
- Audit permission request screens for benefit framing
- Check empty states guide users to first value
- Verify progress indicators if multi-step

### Analytics Refactor

Invoke `npx skills use coreyhaines31/marketingskills@analytics-tracking` to verify event tracking:
- Key conversion events tracked (signup, activation, purchase, churn)
- Funnel events for onboarding completion
- Paywall view → purchase conversion tracking
- Event naming follows object-action convention

## Step 9: Security Refactor

If `security` is ⚠:

1. **Hardcoded secrets:** Find with `grep -r "sk_live\|api_key\|secret\|password\|Bearer" --include="*.swift"`
   - Move to Keychain via `KeychainWrapper` or Security framework
   - Replace inline references with Keychain lookups
2. **Missing entitlements:** Verify `.entitlements` file covers all used capabilities
3. **ATS violations:** Check Info.plist for `NSAllowsArbitraryLoads` — remove if present
4. **Logging sensitive data:** Find `print("\|os_log.*token\|Logger.*password" --include="*.swift"`
   - Remove or redact sensitive values from logs

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-privacy-ux` for privacy manifest requirements:
- Required reason APIs declared
- Privacy nutrition labels complete
- Tracking transparency implemented if applicable

## Step 10: iOS 26 Modernization

Run iOS 26 migration using `references/ios26-modernization.md` as the checklist:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` for iOS 26 SwiftUI API patterns.
Invoke `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` for Liquid Glass adoption.

1. **Observation migration:** `@StateObject` → `@State`, `ObservableObject` → `@Observable`, `@EnvironmentObject` → `@Environment`
2. **UIKit bridge removal:** WKWebView wrappers → SwiftUI `WebView`/`WebPage`, UITextView bridges → `TextEditor` with `AttributedString`
3. **Animation modernization:** Manual `animatableData` → `@Animatable` macro, stock curves → custom springs
4. **Liquid Glass adoption:** Remove `presentationBackground`, remove extra toolbar backgrounds, adopt `.glassEffect()` on custom floating views
5. **Toolbar modernization:** Move `.toolbar {}` to per-view (enable morphing), add `ToolbarSpacer`, use `DefaultToolbarItem` for search
6. **Localization migration:** `.strings`/`.stringsdict` → String Catalogs (`.xcstrings`) via `npx skills use CharlesWiltgen/Axiom@axiom-localization`
7. **Concurrency migration:** `DispatchQueue.main.async` → `@MainActor`, enable Swift 6 strict concurrency
8. **Data persistence:** Core Data → SwiftData (`@Model`, `@Query`) via `npx skills use CharlesWiltgen/Axiom@axiom-swiftdata` (if applicable)
9. **Plist cleanup:** Remove `UIRequiresFullscreen`, verify iPad resizable window support

## Step 11: Platform Integration Refactor

If `platform-integration` is ⚠:

### App Intents

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-app-intents-ref` for App Intents patterns:
1. Identify features that should be Siri/Shortcuts accessible
2. Create `AppIntent` for each (with `@Parameter` and `perform()`)
3. Add `AppShortcutsProvider` with suggested phrases
4. Queue any missing intents for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode)

### Deep Links

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-nav` for deep link handling:
1. Verify `.onOpenURL` handler in app entry point
2. Map URL schemes/paths to NavigationPath destinations
3. Test deep links cover main screens

### Widgets (if applicable)

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-extensions-widgets`:
1. If widget target exists but is incomplete, fix timeline provider
2. If no widget target, queue for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode)

## Step 12: Error Handling & Sentry Refactor

### 12.1 Silent Failure Hunt

Launch `pr-review-toolkit:silent-failure-hunter` agent to scan the codebase for:
- `try?` that swallows errors silently
- Empty `catch {}` blocks
- `.catch { _ in }` that discards error context
- Optional chaining that hides failures (e.g., `result?.data` with no nil handling)
- Fallback behavior that masks bugs (default values hiding real problems)
- Network calls without error handling

Present findings with file:line references and severity.

### 12.2 Add Sentry Error Tracking

For each silent failure found, refactor to:
1. Replace `try?` with `do { try } catch { SentrySDK.capture(error: error) }`
2. Add `SentrySDK.capture(error:)` to catch blocks that previously swallowed
3. Add breadcrumbs at key decision points (`SentrySDK.addBreadcrumb()`)
4. Never silently fall back — log the fallback reason to Sentry

### 12.3 Add Performance Tracing

Invoke `npx skills use getsentry/sentry-for-ai@sentry-setup-tracing` to add spans to:
- StoreKit purchase flow
- Network requests (if not auto-instrumented)
- Database queries (SwiftData fetch operations)
- App launch (Time to Full Display)

### 12.4 Add Structured Logging

Invoke `npx skills use getsentry/sentry-for-ai@sentry-setup-logging` to add breadcrumbs to:
- Navigation events
- User actions (key button taps)
- Entitlement checks
- Background task execution

## Step 13: Copy Refactor

If `copy` is ⚠:

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) for copy. For a full anti-AI quality pass across all categories (code structure, architecture, error handling, naming, comments, etc.), invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode). See `premium-core/references/makeover.md`.

## Step 14: Update Project Configuration Files

After refactoring, update all AI assistant configuration files to reflect the new patterns, commands, and architecture.

### 14.1 CLAUDE.md

Invoke `npx skills use anthropics/claude-plugins-official@claude-md-improver` (or `samhvw8/dot-claude@claude-md-architect` if installed) to update CLAUDE.md with:

**Build Commands:**
```markdown
## Build Commands
- Install dependencies: tuist install
- Generate project: tuist generate
- Build: tuist build
- Test: tuist test
- Clean: tuist clean
- Cache deps: tuist cache

Do NOT open .xcodeproj directly. Always run `tuist generate` first.
```

**Architecture:**
```markdown
## Architecture
- Pattern: MVI (Model-View-Intent) with Factory DI
- Each feature has 4 files: Model.swift, Intent.swift, View.swift, Container.swift
- Models use @Observable, Intents use @Injected services
- Views are pure rendering — no logic in view bodies
- iOS 26 minimum — no backwards compatibility, no `if #available`
```

**Conventions:**
```markdown
## Conventions
- Design tokens: never use hardcoded colors or Font.system in views
- Error handling: always capture to Sentry, never use try? without logging
- Concurrency: Swift 6 strict, @MainActor for UI, no DispatchQueue.main
- Liquid Glass: use .glassEffect() for floating views, per-view toolbars for morphing
- Localization: String Catalogs (.xcstrings), no .strings files
- Data: SwiftData @Model + @Query, no Core Data
```

### 14.2 AGENTS.md

If project uses agent-based workflows, create/update AGENTS.md with:
- Which Axiom skills are relevant to this codebase
- MVI migration patterns for new features
- Sentry instrumentation requirements
- Premium-ios verb commands available

### 14.3 Multi-Editor Config Sync

If `phrazzld/claude-config@sync-configs` skill is installed, invoke it to sync CLAUDE.md to:
- `.cursorrules` — Cursor AI rules
- `.github/copilot-instructions.md` — GitHub Copilot instructions
- `.gemini/context.md` — Gemini context

If `krzysztofsurdy/code-virtuoso@agentic-rules-writer` is installed, invoke it as an alternative to generate rules for all editors from the codebase.

If neither is installed, offer to install:
```bash
npx skills add phrazzld/claude-config@sync-configs -g -y
```

## Step 15: Verify

Build verification:
1. Run `tuist build` (or Xcode MCP `BuildProject`) to ensure refactored code compiles
2. Run Axiom agents in parallel for post-refactor validation:
   - `axiom:concurrency-auditor` — verify Swift 6 compliance of refactored code
   - `axiom:memory-auditor` — verify no retain cycles introduced
   - `axiom:swiftui-architecture-auditor` — verify MVI pattern compliance
   - `axiom:modernization-helper` — verify no deprecated APIs remain
   - `axiom:liquid-glass-auditor` — verify Liquid Glass adoption
3. Run `pr-review-toolkit:silent-failure-hunter` agent again to confirm zero silent failures remain
4. Verify CLAUDE.md accurately reflects current project state
5. Report what was changed and any remaining issues
