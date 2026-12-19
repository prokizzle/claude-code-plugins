# iOS Init

Scaffold missing infrastructure for an iOS project. Detection-first: only creates what doesn't exist.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing`.

Also detect notification-related infrastructure:
- **UNUserNotificationCenter usage** — search for `import UserNotifications` and `UNUserNotificationCenter`
- **Push entitlement** — check `.entitlements` files for `aps-environment` key
- **Notification Service Extension** — look for a target with `UNNotificationServiceExtension` subclass
- **Third-party notification SDKs** — check SPM/CocoaPods for Firebase Messaging (`FirebaseMessaging`), OneSignal (`OneSignalFramework`), or Amazon SNS

Present findings:
```
Missing infrastructure:

  infra:         ✗ No Tuist project found
  design-tokens: ✗ No theme system
  monetization:  ✗ No StoreKit configuration
  notifications: ✗ No notification setup detected

Already exists:
  architecture:  ✓ MVI pattern detected
  typography:    ⚠ (run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (configure mode) to fix)

Init all missing? Or pick areas.
```

If notifications are missing and the app would benefit from them, recommend:
"Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (notifications mode) to set up push and local notification architecture."

## Step 2: Infrastructure Init

If `infra` is missing:

### 2.1 Install Tuist Skills

Check for Tuist skills. If not installed:
```
/find-skills tuist
```
Install: `using-tuist-generated-projects`, `npx skills use tuist/tuist@migrating-to-tuist-generated-projects`

### 2.2 Create Tuist Project

Create `Project.swift` and `Tuist/Package.swift` using template in `references/tuist-config.md`.

Key settings:
- `DEVELOPMENT_TEAM` — ask user for team ID
- **Deployment target: iOS 26.0** (mandatory — no backwards compatibility)
- Automatic code signing
- SPM dependencies: Factory + Nuke + Lottie (design system is native SwiftUI, OmniLottie playback via lottie-ios)
- `UIAppFonts` in Info.plist (empty array, populated by `create` later)
- StoreKit configuration file reference
- Tuist cache enabled
- Swift 6 language mode enabled (strict concurrency)
- **No `UIRequiresFullscreen`** — iPad resizable windows required

### 2.3 Verify

```bash
tuist install && tuist generate
```

Must exit 0 before proceeding.

## Step 3: Design System Scaffold

If `design-tokens` is missing:

Create the **scaffold only** — empty token files and ThemeProvider wrapper. Actual design choices are made by `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode).

From `references/native-theme-engine.md`:
- `ThemeProvider.swift` — wrapper view
- `ThemeManager.swift` — observable theme state

From `references/native-design-tokens.md`:
- `ColorTokens.swift` — with placeholder ocean preset
- `TypographyTokens.swift` — with system font defaults
- `SpacingTokens.swift` — standard scale
- `ShadowTokens.swift` — standard elevations

App entry point:
```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            ThemeProvider {
                ContentView()
            }
        }
    }
}
```

## Step 4: Monetization Scaffold

If `monetization` is missing:

### 4.1 StoreKit Configuration

Prompt user to create `.storekit` configuration file in Xcode (cannot be created programmatically).

### 4.2 StoreManager

Scaffold `StoreManager` from `references/storekit-config.md`:
- Product loading
- Purchase flow
- Entitlement checking
- Restore purchases
- Wire with Factory DI (`@Injected`)

## Step 5: Sentry Setup

Invoke `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk` to integrate the Sentry SDK for crash reporting, performance tracing, and error tracking.

### 5.1 SDK Installation

Add Sentry to SPM dependencies in `Tuist/Package.swift`:
```swift
.package(url: "https://github.com/getsentry/sentry-cocoa", from: "8.0.0")
```

### 5.2 SDK Initialization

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
    options.enableTimeToFullDisplayTracing = true
}
```

### 5.3 Project Setup via MCP

If user has Sentry MCP configured, use it to automate:
- `create_project` → create Sentry project for the app
- `create_dsn` → generate DSN
- `find_dsns` → retrieve existing DSN if project exists

Store DSN securely (not hardcoded — use Keychain or build configuration).

### 5.4 Verify

Trigger a test crash in simulator to confirm events reach Sentry dashboard.

## Step 6: CLAUDE.md

If no CLAUDE.md exists or build commands section is missing:

```markdown
## Build Commands
- Install dependencies: tuist install
- Generate project: tuist generate
- Build: tuist build
- Test: tuist test
- Cache dependencies: tuist cache

Do NOT open .xcodeproj directly. Always use tuist generate first.
```

## Step 7: AWS Setup

If the project will use Bedrock asset generation (Bedrock Image) or IAM management:

1. Check if `AWS_PROFILE` is configured: `aws sts get-caller-identity --profile <your-profile>`
2. If not configured, guide user through `references/aws-setup.md`
3. Verify Bedrock Image MCP is responsive
4. Verify IAM MCP is responsive (for team member access management)

Skip if user confirms no AWS services needed.

## Step 8: Verify

Run `tuist generate && tuist build` to confirm everything works together. Report what was created.
