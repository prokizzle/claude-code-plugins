# iOS Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are iOS-specific overlays (categories 12-15) plus the existing platform-specific areas.

When running an audit, load the shared base FIRST, then apply these overlays.

## Area: infra

**Primary signals:**
- `glob **/Project.swift` — Tuist project definition
- `glob **/Tuist/Package.swift` — Tuist package dependencies
- `glob **/*.xcodeproj` or `**/*.xcworkspace` — Xcode project exists

**Quality signals:**
- Run `tuist generate` → exit code 0
- Run `tuist build` → exit code 0
- `grep "import Factory" **/*.swift` — DI dependency present
- `grep "import NukeUI" **/*.swift` — image loading present

**Status:**
- ✗ No `Project.swift` AND no `.xcodeproj`
- ⚠ `.xcodeproj` exists but no Tuist `Project.swift` (needs migration); OR Tuist exists but build fails
- ✓ `tuist generate && tuist build` succeeds

**Migration trigger:** If `.xcodeproj` exists without `Project.swift`, flag for Tuist migration in refactor Step 1.5.

## Area: project-config

**Primary signals:**
- `glob **/CLAUDE.md` — Claude Code configuration
- `glob **/.cursorrules` — Cursor rules
- `glob **/.github/copilot-instructions.md` — Copilot instructions
- `glob **/.gemini/context.md` — Gemini context
- `glob **/AGENTS.md` — Agent configuration

**Quality signals:**
- CLAUDE.md contains build commands section
- CLAUDE.md mentions architecture pattern (MVI)
- CLAUDE.md mentions iOS 26 / deployment target
- CLAUDE.md mentions Tuist (not raw xcodebuild)
- Multi-editor configs exist and are consistent with CLAUDE.md

**Status:**
- ✗ No CLAUDE.md or empty/stale
- ⚠ CLAUDE.md exists but missing build commands, architecture, or conventions
- ✓ CLAUDE.md + build commands + architecture + conventions; multi-editor configs synced

## Area: architecture

**Primary signals:**
- `grep -r "@Injected" --include="*.swift"` — Factory DI usage
- `glob **/*Model.swift` + `**/*Intent.swift` + `**/*View.swift` + `**/*Container.swift` — MVI 4-file pattern
- `grep -r "import Factory" --include="*.swift"` — Factory framework

**Quality signals:**
- Count features with full MVI pattern vs partial
- Check for logic in view bodies (`grep -r "func.*{" **/*View.swift` beyond body)
- Check for `@StateObject` / `@ObservableObject` (MVVM indicators)

**Status:**
- ✗ No DI, no clear architecture pattern, logic in views
- ⚠ MVVM/MVC detected (`@StateObject`, `@ObservableObject`); some separation but no Factory; mixed patterns
- ✓ MVI 4-file structure consistent; `@Injected` used; all features follow pattern

## Area: design-tokens

**Primary signals:**
- `grep -r "ThemeProvider\|ThemeManager\|@Environment.*colors" --include="*.swift"` — theme system
- `grep -r "ColorTokens\|TypographyTokens\|ShadowTokens" --include="*.swift"` — token definitions
- `glob **/*Tokens.swift` or `**/*Theme.swift` — token files

**Quality signals:**
- `grep -r "Color\.\(blue\|red\|green\|primary\|secondary\)" --include="*.swift"` — system colors in views (bad)
- `grep -r "#[0-9a-fA-F]\{6\}" --include="*.swift"` — hardcoded hex in views (bad)
- Count: token references vs hardcoded colors

**Status:**
- ✗ System colors only, no token files
- ⚠ Some custom colors but hardcoded in views; no ThemeProvider
- ✓ Token files + ThemeProvider + views reference tokens, not raw colors

## Area: typography

**Primary signals:**
- `grep -r "UIAppFonts" **/*Info.plist*` — fonts registered
- `glob **/*.ttf **/*.otf` — font files present
- `grep -r "WhiteLabelConfig.*fontFamily\|Font\.custom" --include="*.swift"` — custom font usage

**Quality signals:**
- Count: `Font.system` vs `Font.custom` usage
- Check: typography token scale defined (heading, body, caption sizes)

**Status:**
- ✗ System font only, no font files, no `UIAppFonts`
- ⚠ Fonts present but not mapped to type scale; inconsistent usage
- ✓ Font files + UIAppFonts + typography tokens + consistent usage

## Area: animations

**Primary signals:**
- `grep -r "sprayEffect\|riseEffect\|glowEffect\|shakeEffect\|bounceEffect\|confettiEffect" --include="*.swift"` — premium micro-interactions
- `grep -r "PulseAnimation\|WaveAnimation\|FloatingParticles\|SuccessCheckmark" --include="*.swift"` — complex animations
- `grep -r "matchedGeometryEffect\|navigationTransition" --include="*.swift"` — transitions

**Quality signals:**
- Count: `.animation(.default)` or `.animation(.easeInOut)` (stock defaults)
- Check: custom spring curves defined

**Status:**
- ✗ No animation code beyond `.animation(.default)`
- ⚠ Some animations but stock curves; no micro-interactions
- ✓ Premium effects + custom transitions + micro-interactions

## Area: icons

**Primary signals:**
- `grep -r "Image(systemName:" --include="*.swift"` — SF Symbols usage count
- `glob **/*.xcassets/**/Contents.json` — custom image assets
- Check: tab bar / bottom nav icon source

**Quality signals:**
- Count: SF Symbols in navigation (tab bar, primary nav)
- Count: custom assets vs SF Symbols ratio

**Status:**
- ✗ SF Symbols for everything including tab bar
- ⚠ Mix of SF Symbols and custom; tab bar still uses SF Symbols
- ✓ Custom icons for nav + features; SF Symbols only for system actions (back, share, search)

## Area: copy

**Primary signals:**
- `grep -r 'Text("' --include="*.swift"` — inline string literals count
- `glob **/*.strings **/*.stringsdict` — localization files

**Quality signals:**
- Run AI-ism scan (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection patterns)
- Count flagged strings

**Status:**
- ✗ No app copy written yet
- ⚠ Copy exists but AI-isms detected
- ✓ Humanizer has run, zero AI-isms

## Area: monetization

**Primary signals:**
- `glob **/*.storekit` — StoreKit configuration file
- `grep -r "StoreManager\|StoreKit\|Product\.products" --include="*.swift"` — StoreKit 2 usage
- `grep -r "PaywallView\|SubscriptionView" --include="*.swift"` — paywall UI

**Quality signals:**
- Check: restore purchases implemented
- Check: entitlement checking present
- Check: purchase error handling

**Status:**
- ✗ No `.storekit` file, no StoreManager
- ⚠ `.storekit` exists but products misconfigured or no paywall
- ✓ StoreKit 2 + StoreManager + paywall + restore + error handling

## Area: components

**Primary signals:**
- `grep -r "PremiumButton\|PremiumCard\|PremiumTextField\|ToastManager" --include="*.swift"` — design-system components
- `glob **/*Components.swift` or `**/DesignSystem/**/*.swift` — component library files

**Quality signals:**
- Count: stock `Button {` vs `PremiumButton` usage in feature views
- Count: manual card styling (`.background(Color.` + `.cornerRadius`) vs `PremiumCard`
- Count: stock `TextField(` vs `PremiumTextField` usage
- Check: components reference tokens, not raw colors

**Status:**
- ✗ No design-system components exist
- ⚠ Components exist but stock controls still used for primary UI
- ✓ All primary UI uses design-system components; stock only for system controls

## Area: security

**Primary signals:**
- `grep -r "sk_live\|api_key\|secret\|password\|Bearer" --include="*.swift"` — hardcoded secrets
- `grep -r "Keychain\|KeychainWrapper" --include="*.swift"` — secure storage usage
- Check `*.entitlements` files exist

**Quality signals:**
- Check: App Transport Security not disabled in Info.plist
- Check: no `NSAllowsArbitraryLoads = YES`

**Status:**
- ✗ API keys hardcoded in source
- ⚠ Keys in config but not Keychain; missing entitlements
- ✓ Keychain for secrets; proper entitlements; ATS enabled

## Area: ios26-modernization

**Primary signals:**
- `grep -r "@StateObject\|@ObservableObject\|@EnvironmentObject\|@Published" --include="*.swift"` — old observation patterns
- `grep -r "WKWebView\|UITextView" --include="*.swift"` — UIKit bridges with SwiftUI replacements
- `grep -r "UIRequiresFullscreen" --include="*.plist"` — deprecated iPad key
- `grep -r "presentationBackground\|presentationCornerRadius" --include="*.swift"` — Liquid Glass conflicts
- `grep -r "animatableData\|AnimatablePair" --include="*.swift"` — manual animation data
- `find . -name "*.strings" -o -name "*.stringsdict"` — old localization format
- `grep -r "NSPersistentContainer\|NSManagedObject\|import CoreData" --include="*.swift"` — Core Data
- `grep -r "DispatchQueue\.main\.\(async\|sync\)" --include="*.swift"` — old concurrency

**Quality signals:**
- Count: total deprecated pattern instances
- Check: `.glassEffect()` used on custom floating views
- Check: toolbar morphing (per-view `.toolbar {}` inside NavigationStack)
- Check: `.searchToolbarBehavior(.minimize)` on searchable views

**Status:**
- ✗ Multiple deprecated patterns, no iOS 26 API adoption
- ⚠ Some migration done but deprecated code remains
- ✓ Zero deprecated patterns; iOS 26 APIs adopted throughout

See `references/ios26-modernization.md` for full deprecated → modern mapping.

## Area: platform-integration

**Primary signals:**
- `grep -r "AppIntent\|AppShortcutsProvider\|@Parameter" --include="*.swift"` — App Intents
- `grep -r "WidgetKit\|TimelineProvider\|Widget {" --include="*.swift"` — Widgets
- `grep -r "ActivityKit\|ActivityAttributes" --include="*.swift"` — Live Activities
- `grep -r "CSSearchableItem\|NSUserActivity.*isEligibleForSearch" --include="*.swift"` — Spotlight
- `grep -r "\.onOpenURL\|URLComponents.*scheme" --include="*.swift"` — Deep linking

**Quality signals:**
- Count: App Intents defined vs features that should have them
- Check: AppShortcutsProvider with phrases
- Check: Widget timeline refresh strategy appropriate
- Check: Deep links handle all major screens

**Status:**
- ✗ No App Intents, no widgets, no deep links
- ⚠ Some integration but incomplete (widgets without Live Activities, intents without phrases)
- ✓ App Intents + Shortcuts + Widgets + deep links covering key features

## Area: observability

**Primary signals:**
- `grep -r "import Sentry\|SentrySDK" --include="*.swift"` — Sentry SDK imported
- `grep -r "SentrySDK.start" --include="*.swift"` — SDK initialized
- `grep -r "SentrySDK.capture\|addBreadcrumb" --include="*.swift"` — error capture + breadcrumbs

**Quality signals:**
- Count: `try?` without `SentrySDK.capture` (silent failures)
- Count: empty `catch {}` blocks
- Check: `tracesSampleRate` > 0 (performance tracing enabled)
- Check: `enableAutoSessionTracking` = true
- Check: DSN not hardcoded in source (build config or Keychain)
- Count: breadcrumbs at key decision points (navigation, purchases, auth)

**Status:**
- ✗ No Sentry SDK, no error tracking
- ⚠ SDK installed but silent failures present; missing breadcrumbs; no tracing
- ✓ SDK + tracing + breadcrumbs at all key points + zero silent failures

## Area: rendering-complexity

Detects whether the app uses custom rendering beyond stock SwiftUI components.

### ✗ stock
- Only standard SwiftUI views (List, Form, NavigationStack, etc.)
- No Canvas, Metal, SpriteKit, or RealityKit usage
- No Rive files, few designer assets in asset catalog

### ⚠ mixed
- Some Canvas usage for custom views
- A few designer illustrations in asset catalog
- Standard navigation with occasional custom drawing

### ✓ graphics-rich
- Canvas views for core UI surfaces
- Metal .metal shader files present
- SpriteKit scenes or RealityKit entities in use
- Rive .riv files in bundle
- 50+ designer illustration assets in asset catalog
- Custom CALayer subclasses

## Area: swiftui-antipatterns

### What to check
- `NavigationStack` nested >2 levels when flat path-based navigation would work
- `GeometryReader` used for responsive layout (should use `ViewThatFits`, `Layout` protocol, or `containerRelativeFrame`)
- `.sheet()` and `.fullScreenCover()` on every screen without differentiation
- `@State` managing shared state across multiple views (should be `@Observable` model)
- Manual `onAppear { Task { ... } }` data loading instead of `.task {}` modifier
- `List { ForEach { ... } }` where plain `ForEach` in `ScrollView` would perform better
- Inline `Color(red:green:blue:)` instead of design token colors

### Status grades
- ✗ SwiftUI antipatterns detected: [count] findings
- ⚠ Some patterns acceptable in context (justified in code comments)
- ✓ Idiomatic SwiftUI throughout

## Area: ai-ui-patterns

### What to check
Extends the existing Generic Native AI UI Audit. Full "AI demo app" detection:

- **Card-ification**: Every content piece in a rounded-corner card with shadow — check `RoundedRectangle` and `.shadow()` frequency vs distinct visual treatments
- **Glass overuse**: `.glassEffect` or `.ultraThinMaterial` on >30% of surfaces
- **Dashboard tiles**: `LazyVGrid` with metric cards on non-dashboard apps
- **Hero headers**: Large title + subtitle + image at top of non-landing screens
- **Decorative empty states**: Illustration-heavy empty states with no clear CTA
- **Particle/confetti/glow**: Animation effects that don't celebrate a user achievement
- **Uniform spacing**: Every gap is the same value (no visual hierarchy via spacing variation)
- **Inter/SF Pro monotony**: No typographic personality — just system font at different weights
- **Perfect symmetry**: Grid-locked layouts with no organic visual flow
- **Settings card gallery**: Settings screen where every option is a card instead of grouped list

### Status grades
- ✗ AI UI patterns detected: [count] findings — run makeover
- ⚠ Some patterns present but intentional (justified)
- ✓ UI feels intentional and human-designed

## Area: ios-accessibility-antipatterns

### What to check
AI-generated accessibility issues (beyond standard a11y audits):

- Hardcoded font sizes instead of Dynamic Type (`.font(.system(size: 16))` vs `.font(.body)`)
- Missing `accessibilityLabel` on custom interactive elements
- Touch targets below 44x44pt (check frame sizes on Button, tap gesture views)
- Color-only status indicators (no icon or text fallback)
- Decorative images marked as informative (missing `accessibilityHidden(true)`)
- Focus order following view hierarchy not logical flow
- Missing `accessibilityAction` alternatives for gesture-only interactions

### Status grades
- ✗ AI accessibility antipatterns detected: [count]
- ✓ Accessibility follows HIG throughout
