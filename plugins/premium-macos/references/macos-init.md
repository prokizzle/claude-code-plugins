# macOS Init

Scaffold missing infrastructure for a macOS Tahoe app. Detection-first: only creates what doesn't exist.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. The init uses this context to:
- **Choose distribution strategy** — target audience informs App Store vs direct vs both
- **Set sandbox scope** — features determine required entitlements
- **Select dependencies** — app category drives framework needs

Do not proceed without this file.

## Step 1: Detection

Scan the project using `references/macos-detection-rules.md`. Filter to areas with status `✗ missing`.

Present findings:

```
Missing infrastructure:

  window-management:  ✗ No WindowGroup or NSWindow found
  appkit-integration: ✗ No scene bridging configured
  menu-bar:           ✗ No .commands or keyboard shortcuts
  distribution:       ✗ No entitlements or signing
  liquid-glass:       ✗ No Liquid Glass adoption
  sandbox:            ✗ No sandbox configured

Already exists:
  window-management:  ✓ WindowGroup with defaultSize

Init all missing? Or pick areas.
```

## Step 2: Distribution Strategy

Ask the user to choose before scaffolding:

> **Distribution strategy:**
> 1. Mac App Store only — sandbox required, Apple handles updates
> 2. Direct only — Developer ID signing, Sparkle for updates, more freedom
> 3. Both — two build configurations, maximum reach

This decision affects entitlements, signing, and dependency choices.

## Step 3: macOS Target Scaffold

### 3.1 Tuist Project

If using Tuist, add macOS target to `Project.swift`:
- **Deployment target: macOS 26.0** (mandatory — no backwards compatibility)
- Bundle identifier and team ID
- Swift 6 language mode (strict concurrency)
- SPM dependencies: Factory (DI)
- Add Sparkle dependency if direct distribution chosen

### 3.2 SwiftPM Project

If using SwiftPM, configure `Package.swift`:
- Platform: `.macOS(.v26)`
- Dependencies: Factory, Sparkle (if direct distribution)

### 3.3 Verify Build

```bash
# Tuist
tuist install && tuist generate && tuist build

# SwiftPM
swift build
```

Must exit 0 before proceeding.

## Step 4: Code Signing Configuration

### App Store

- Set signing to Automatic in Xcode/Tuist
- Ensure Apple Distribution certificate installed
- Provisioning profile: Mac App Store

### Direct Distribution

- Developer ID Application certificate required
- No provisioning profile needed
- Hardened Runtime: enable in build settings

### Both

- Create two build configurations: `Release-AppStore` and `Release-Direct`
- AppStore config: Apple Distribution signing, sandbox entitlements
- Direct config: Developer ID signing, broader entitlements if needed

## Step 5: Sandbox & Entitlements

Create `.entitlements` file based on distribution strategy and app needs:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "...">
<plist version="1.0">
<dict>
    <key>com.apple.security.app-sandbox</key>
    <true/>
    <key>com.apple.security.network.client</key>
    <true/>
    <!-- Add only entitlements the app actually needs -->
</dict>
</plist>
```

Follow principle of least privilege. Only add entitlements the app requires. Refer to `references/macos-distribution.md` for the full entitlements table.

## Step 6: Sentry Setup

Invoke `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk` to integrate crash reporting and performance tracing.

### 6.1 SDK Installation

Add Sentry to SPM dependencies:

```swift
.package(url: "https://github.com/getsentry/sentry-cocoa", from: "8.0.0")
```

### 6.2 SDK Initialization

In `App.swift` or `AppDelegate`:

```swift
import Sentry

SentrySDK.start { options in
    options.dsn = "YOUR_DSN"
    options.tracesSampleRate = 1.0
    options.profilesSampleRate = 1.0
    options.enableAutoSessionTracking = true
    options.enableSwiftAsyncStacktraces = true
    options.attachScreenshot = true
    options.attachViewHierarchy = true
    options.enableMetricKit = true
}
```

### 6.3 Project Setup via MCP

If user has Sentry MCP configured, use it to automate:
- `create_project` — create Sentry project for the macOS app
- `create_dsn` — generate DSN
- `find_dsns` — retrieve existing DSN if project exists

Store DSN securely (not hardcoded — use Keychain or build configuration).

### 6.4 Verify

Launch app in simulator/debug and trigger a test crash to confirm events reach Sentry.

## Step 7: CLAUDE.md

If no CLAUDE.md exists or build commands section is missing:

```markdown
## Build Commands
- Install dependencies: tuist install (or swift package resolve)
- Generate project: tuist generate
- Build: tuist build (or swift build)
- Test: tuist test (or swift test)
- Cache dependencies: tuist cache

## Distribution
- App Store: Archive with Release-AppStore scheme
- Direct: Archive with Release-Direct scheme, notarize, staple
- Sparkle: Update appcast.xml after each direct release

Do NOT open .xcodeproj directly. Always use tuist generate first.
```

## Step 8: Verify

Run full build to confirm everything works:

```bash
tuist generate && tuist build
```

Report what was created (target, distribution strategy, signing, entitlements, Sentry, CLAUDE.md).

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — SwiftUI 26 macOS APIs for scaffold templates
- `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` — Liquid Glass defaults for new macOS windows
- `npx skills use CharlesWiltgen/Axiom@axiom-app-store-submission` — App Store requirements for initial config
- `npx skills use CharlesWiltgen/Axiom@axiom-shipping` — CI/CD and signing automation patterns
