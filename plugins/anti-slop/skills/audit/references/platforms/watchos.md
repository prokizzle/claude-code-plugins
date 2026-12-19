# watchOS Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Area: infra

**Primary signals:**
- `glob **/*.xcodeproj` or `**/*.xcworkspace` — Xcode project exists
- `glob **/Project.swift` — Tuist project definition (if using Tuist)
- Watch target present in project (target with `watchOS` destination or `WKApplication` subclass)

**Quality signals:**
- Watch target builds: `xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator'` → exit 0
- `grep "import WatchKit" **/*.swift` — WatchKit imported
- `grep "import SwiftUI" **/*.swift` in watch target sources — SwiftUI used

**Status:**
- ✗ No watchOS target in project
- ⚠ Watch target exists but build fails; OR watch extension without WKApplication lifecycle
- ✓ Watch target builds, uses WKApplication lifecycle

## Area: project-config

**Primary signals:**
- `glob **/CLAUDE.md` — Claude Code configuration
- Watch-specific build commands documented

**Quality signals:**
- CLAUDE.md mentions watchOS target and build scheme
- CLAUDE.md mentions WatchConnectivity or companion app relationship
- Deployment target documented (watchOS 11+)

**Status:**
- ✗ No CLAUDE.md or no watch references
- ⚠ CLAUDE.md exists but missing watch build commands or architecture
- ✓ CLAUDE.md + watch build commands + architecture + connectivity notes

## Area: architecture

**Primary signals:**
- `grep -r "@Observable\|@Injected" --include="*.swift"` in watch target — state management + DI
- Feature folder structure in watch target sources
- Separation of views from business logic

**Quality signals:**
- Count features with view-model separation vs logic-in-views
- Check for `@StateObject` / `@ObservableObject` (old patterns)
- Check watch models are lightweight (no heavy computed properties)

**Status:**
- ✗ No clear architecture, logic in views, no DI
- ⚠ Some separation but inconsistent; old observation patterns
- ✓ Consistent MVI/MVVM + DI; all features follow pattern

## Area: design-tokens

**Primary signals:**
- `grep -r "Color\.\|\.foregroundColor\|\.background" --include="*.swift"` in watch target
- Token files or theme constants specific to watch

**Quality signals:**
- `grep -r "Color\.\(blue\|red\|green\|primary\)" --include="*.swift"` in watch target — system colors (acceptable on watch but check for consistency)
- High-contrast colors used (watchOS needs brighter colors than iOS)
- Dark-background-first palette (watch is always dark mode)

**Status:**
- ✗ No color system, random hardcoded colors
- ⚠ Some custom colors but no consistent token system; low-contrast colors
- ✓ Token system with high-contrast dark-mode-first palette

## Area: typography

**Primary signals:**
- `grep -r "Font\.\|\.font(" --include="*.swift"` in watch target
- Custom font files registered for watch target

**Quality signals:**
- SF Compact or SF Rounded usage (preferred for watchOS)
- Minimum body size ≥12pt
- Hero/metric numbers ≥36pt
- No more than 3 font weights used across the watch app

**Status:**
- ✗ Default system font with no intentional type scale
- ⚠ Some custom sizing but inconsistent; text too small for glanceability
- ✓ Intentional type scale, SF Compact/Rounded, minimum sizes respected

## Area: complications

**Primary signals:**
- `grep -r "WidgetKit\|TimelineProvider\|CLKComplicationDescriptor" --include="*.swift"` — complication/widget defined
- `glob **/*Widget.swift **/*Complication.swift` — complication files
- Widget extension target in project

**Quality signals:**
- Timeline refresh strategy appropriate (not too aggressive for battery)
- Multiple complication families supported (circular, rectangular, corner)
- Complication shows live/relevant data (not static placeholder)

**Status:**
- ✗ No complications defined
- ⚠ Complication exists but only one family; or static data only
- ✓ Multiple families + dynamic timeline + appropriate refresh

## Area: glanceability

**Primary signals:**
- Inspect watch views for information density
- `grep -r "List\|ForEach\|ScrollView" --include="*.swift"` in watch target — scroll usage

**Quality signals:**
- No screen shows >4 data points simultaneously
- Hero metric visible without scrolling on main screen
- Text truncation handled (no clipped labels)
- Loading states use last-known data, not spinners

**Status:**
- ✗ Screens are dense, require reading; spinners for loading
- ⚠ Some screens glanceable, others overloaded; some spinner usage
- ✓ All screens follow 1–4 metric rule; last-known data for loading

## Area: haptics

**Primary signals:**
- `grep -r "WKInterfaceDevice.*play\|\.sensoryFeedback\|WKHapticType" --include="*.swift"` — haptic usage
- Haptic calls tied to user actions

**Quality signals:**
- Appropriate haptic types (success for confirmations, failure for errors)
- Not over-haptic (≤3 per 10s window)
- No haptics on passive events (data refresh, background update)

**Status:**
- ✗ No haptic feedback implemented
- ⚠ Some haptics but wrong types or over-used
- ✓ Intentional haptic map with appropriate types and frequency

## Area: connectivity

**Primary signals:**
- `grep -r "WCSession\|WatchConnectivity" --include="*.swift"` — Watch Connectivity framework
- `grep -r "transferUserInfo\|sendMessage\|updateApplicationContext" --include="*.swift"` — data transfer methods

**Quality signals:**
- Bidirectional communication (watch ↔ phone)
- Error handling for disconnected states
- Batched transfers (not chatty individual messages)
- Graceful degradation when phone is unreachable

**Status:**
- ✗ No WatchConnectivity, watch app is isolated
- ⚠ WCSession exists but no error handling; or only one-direction
- ✓ Bidirectional + error handling + batched transfers + offline fallback

## Area: icons

**Primary signals:**
- Watch app icon in asset catalog (multiple sizes for watch)
- `grep -r "Image(systemName:" --include="*.swift"` in watch target — SF Symbols

**Quality signals:**
- SF Symbols used at appropriate weight (medium/semibold for watch)
- Custom icons sized for watch (≥24pt tap targets)
- Complication icons provided for all supported families

**Status:**
- ✗ No watch app icon; placeholder or missing complication icons
- ⚠ App icon exists but complication icons missing; SF Symbols at wrong weight
- ✓ Full icon set + complication icons + appropriate SF Symbol weights

## Area: copy

**Primary signals:**
- `grep -r 'Text("' --include="*.swift"` in watch target — inline strings
- String length check (watch copy should be ultra-concise)

**Quality signals:**
- No label exceeds ~20 characters (watch screen width limit)
- Action labels are 1–2 words ("Start", "Log", "Done")
- No AI-isms in watch copy
- Localization files exist for watch strings

**Status:**
- ✗ No app copy written yet
- ⚠ Copy exists but verbose for watch; AI-isms detected
- ✓ Ultra-concise copy, 1–2 word actions, zero AI-isms

## Area: monetization

**Primary signals:**
- `grep -r "StoreKit\|Product\.products\|StoreManager" --include="*.swift"` in watch target
- Paywall or upgrade prompt in watch app

**Quality signals:**
- Watch respects iOS entitlements (shared container or API check)
- No full paywall flow on watch (defers to iOS for purchase)
- Feature gating works correctly on watch

**Status:**
- ✗ No monetization awareness on watch
- ⚠ StoreKit referenced but entitlement sync broken or full paywall on watch
- ✓ Entitlements synced from iOS; watch gates features correctly; purchase defers to phone

## Area: security

**Primary signals:**
- `grep -r "sk_live\|api_key\|secret\|password\|Bearer" --include="*.swift"` in watch target — hardcoded secrets
- `grep -r "Keychain" --include="*.swift"` in watch target — secure storage

**Quality signals:**
- No secrets hardcoded in watch target source
- Sensitive data redacted in always-on display
- Authentication state synced from iOS (not duplicated)

**Status:**
- ✗ API keys hardcoded; sensitive data visible in always-on
- ⚠ No hardcoded secrets but always-on display leaks data
- ✓ No secrets in source; AOD redaction; auth synced from iOS

## Area: notifications

**Primary signals:**
- `grep -r "UNUserNotificationCenter\|UNNotificationCategory" --include="*.swift"` in watch target
- Notification category actions defined for watch
- Custom notification view (WKUserNotificationHostingController or SwiftUI)

**Quality signals:**
- Short-look and long-look notification layouts defined
- Actionable notifications with quick-reply or confirm/dismiss
- Notification grouping configured
- Not over-notifying (respects user's wrist-tap tolerance)

**Status:**
- ✗ No notification handling on watch
- ⚠ Notifications arrive but no custom layout or actions
- ✓ Custom layouts + actionable categories + appropriate frequency
