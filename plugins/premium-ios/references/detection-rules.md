# iOS Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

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
- ⚠ Project exists but `tuist generate` or `tuist build` fails
- ✓ `tuist generate && tuist build` succeeds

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
- Run AI-ism scan (see `premium-core:humanize` detection patterns)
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
