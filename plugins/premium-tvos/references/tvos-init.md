# tvOS Init

Scaffold missing infrastructure for a tvOS project. Detection-first: only creates what doesn't exist.

> **Axiom skill:** `npx skills use CharlesWiltgen/Axiom@axiom-tvos` — invoke for Tuist tvOS target configuration and Apple TV best practices.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. Init decisions depend on:
- **App category** — media apps need playback infra; utilities need different patterns
- **Content strategy** — determines Top Shelf content style (inset vs sectioned)
- **Target audience** — accessibility requirements affect initial scaffolding

Do not proceed without this file.

## Step 1: Detection

Scan the project using `references/tvos-detection-rules.md`. Filter to areas with status `✗ missing`.

Present findings:
```
Missing infrastructure:

  infra:            ✗ No tvOS target found
  top-shelf:        ✗ No Top Shelf extension
  focus-management: ✗ No focus engine setup
  navigation:       ✗ No TabView or shelves

Already exists:
  storage:          ✓ CloudKit configured
  accessibility:    ⚠ (run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (audit mode) to fix)

Init all missing? Or pick areas.
```

## Step 2: tvOS Target Setup

If no tvOS target exists:

### 2.1 Tuist Configuration

Add tvOS target to `Project.swift`:

```swift
.target(
    name: "MyAppTV",
    destinations: [.appleTv],
    product: .app,
    bundleId: "com.example.myapp.tv",
    deploymentTargets: .tvOS("26.0"),
    infoPlist: .extendingDefault(with: [
        "UILaunchStoryboardName": "LaunchScreen",
        "NSAppTransportSecurity": ["NSAllowsArbitraryLoads": false],
    ]),
    sources: ["Targets/MyAppTV/Sources/**"],
    resources: ["Targets/MyAppTV/Resources/**"],
    dependencies: [
        .external(name: "Factory"),
        .external(name: "Sentry"),
    ]
)
```

Key settings:
- **Deployment target: tvOS 26.0** (mandatory — no backwards compatibility)
- **No Nuke dependency** — use `AsyncImage` or system URL caching on tvOS
- **No UIKit lifecycle** — SwiftUI `App` protocol only
- **Swift 6 language mode** enabled (strict concurrency)

### 2.2 SPM Dependencies

In `Tuist/Package.swift`:

```swift
let package = Package(
    name: "MyAppDependencies",
    dependencies: [
        .package(url: "https://github.com/hmlongco/Factory", from: "2.0.0"),
        .package(url: "https://github.com/getsentry/sentry-cocoa", from: "8.0.0"),
    ]
)
```

Dependencies:
- **Factory** — dependency injection (same as iOS)
- **Sentry** — crash reporting and performance tracing
- No image loading library needed — `AsyncImage` handles TV use cases

### 2.3 Verify

Run `tuist install && tuist generate` — must exit 0 before proceeding.

## Step 3: Top Shelf Extension

If `top-shelf` is missing:

### 3.1 Add Extension Target

```swift
.target(
    name: "TopShelfExtension",
    destinations: [.appleTv],
    product: .tvTopShelfExtension,
    bundleId: "com.example.myapp.tv.topshelf",
    deploymentTargets: .tvOS("26.0"),
    sources: ["Targets/TopShelfExtension/Sources/**"],
    resources: ["Targets/TopShelfExtension/Resources/**"]
)
```

### 3.2 Provider Implementation

```swift
import TVServices

class ContentProvider: TVTopShelfContentProvider {
    override func loadTopShelfContent() async -> TVTopShelfContent? {
        let items = await fetchFeaturedItems()
        let section = TVTopShelfItemCollection(items: items)
        return TVTopShelfSectionedContent(sections: [
            TVTopShelfSectionedContent.Section(items: items)
        ])
    }
}
```

### 3.3 Verify

Build Top Shelf extension target. Confirm it compiles without errors.

## Step 4: Sentry Setup

Invoke `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk` to integrate the Sentry SDK for crash reporting and performance tracing.

### 4.1 SDK Initialization

In `App.swift`:

```swift
import Sentry

init() {
    SentrySDK.start { options in
        options.dsn = "YOUR_DSN"
        options.tracesSampleRate = 1.0
        options.profilesSampleRate = 1.0
        options.enableAutoSessionTracking = true
        options.enableSwiftAsyncStacktraces = true
    }
}
```

Note: tvOS does not support `attachScreenshot`, `attachViewHierarchy`, or `enableMetricKit`. These are iOS-only options.

### 4.2 Project Setup via MCP

If user has Sentry MCP configured, use it to automate:
- `create_project` with platform `tvos`
- `create_dsn` for the new project
- `find_dsns` if project already exists

Store DSN securely (build configuration, not hardcoded).

### 4.3 Verify

Build and run. Trigger a test event to confirm Sentry receives it.

## Step 5: tvOS Info.plist Settings

Ensure these are set in Info.plist or `extendingDefault`:

| Key | Value | Reason |
|-----|-------|--------|
| `UILaunchStoryboardName` | `LaunchScreen` | Required for tvOS launch |
| `UIUserInterfaceStyle` | `Dark` | Recommended default for TV |
| `NSAppTransportSecurity` | No arbitrary loads | Security best practice |

tvOS-specific keys NOT applicable (do not set):
- `UIRequiresFullScreen` — tvOS is always fullscreen
- `UISupportedInterfaceOrientations` — tvOS is always landscape
- `UIAppFonts` — only if using custom fonts (test on real TV first)

## Step 6: CLAUDE.md

If no CLAUDE.md exists, create one with build commands (`tuist install`, `tuist generate`, `tuist build --scheme MyAppTV`), architecture notes (tvOS 26.0, SwiftUI + Factory DI, focus engine, horizontal shelves, Top Shelf extension), and the rule: "Do NOT open .xcodeproj directly."

## Step 7: Verify

Run `tuist generate && tuist build`. Report created targets and next steps: `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (create mode) and `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (audit mode).
