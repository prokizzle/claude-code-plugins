---
name: premium-ios-init
description: Use when scaffolding a new iOS project or adding missing infrastructure. Detects what's missing (Tuist, SPM deps, project structure, StoreKit config, design tokens scaffold) and sets it up. Triggers on 'init iOS project', 'setup Tuist', 'add dependencies', 'scaffold iOS app', 'start iOS project'
---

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
  typography:    ⚠ (use /premium-ios-configure to fix)

Init all missing? Or pick areas.
```

If notifications are missing and the app would benefit from them, recommend:
"Run `/premium-ios-notifications` to set up push and local notification architecture."

## Step 2: Infrastructure Init

If `infra` is missing:

### 2.1 Install Tuist Skills

Check for Tuist skills. If not installed:
```
/find-skills tuist
```
Install: `using-tuist-generated-projects`, `migrating-to-tuist-generated-projects`

### 2.2 Create Tuist Project

Create `Project.swift` and `Tuist/Package.swift` using template in `references/tuist-config.md`.

Key settings:
- `DEVELOPMENT_TEAM` — ask user for team ID
- Automatic code signing
- SPM dependencies: Factory + Nuke (design system is native SwiftUI)
- `UIAppFonts` in Info.plist (empty array, populated by `create` later)
- StoreKit configuration file reference
- Tuist cache enabled

### 2.3 Verify

```bash
tuist install && tuist generate
```

Must exit 0 before proceeding.

## Step 3: Design System Scaffold

If `design-tokens` is missing:

Create the **scaffold only** — empty token files and ThemeProvider wrapper. Actual design choices are made by `/premium-ios-create`.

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

## Step 5: CLAUDE.md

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

## Step 6: Verify

Run `tuist generate && tuist build` to confirm everything works together. Report what was created.
