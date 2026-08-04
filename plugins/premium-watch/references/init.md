# watchOS Init

Scaffold missing infrastructure for a watchOS app. Detection-first: only creates what doesn't exist.

## Step 1: Companion Detection

The watchOS target requires an iOS companion app. Verify:

1. **iOS project exists** — `glob **/*.xcodeproj` or `glob **/Project.swift` (Tuist)
2. **iOS target builds** — run build for iOS scheme
3. **Shared App Group** — check for app group capability in iOS entitlements

If no iOS project found:
> "watchOS apps require an iOS companion. Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (init mode) first to set up the iOS project, then return here."

Stop and do not proceed without a companion.

## Step 2: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing`.

Present findings:
```
Missing watch infrastructure:

  infra:         ✗ No watchOS target
  connectivity:  ✗ No WatchConnectivity
  architecture:  ✗ No watch architecture

Already exists:
  security:      ✓ No issues
  project-config: ⚠ (run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (configure mode) to fix)

Init all missing? Or pick areas.
```

## Step 3: Add watchOS Target

### 3.1 Tuist Project (if using Tuist)

Add watchOS target to `Project.swift`:
- Product type: `.watch2App` (modern WKApplication lifecycle)
- Deployment target: watchOS 11.0
- Bundle ID: `{ios-bundle-id}.watchkitapp`
- Sources: `WatchApp/Sources/**`
- Resources: `WatchApp/Resources/**`
- Link shared SPM packages (Factory, any shared models)
- Set `DEVELOPMENT_TEAM` matching iOS target
- Enable Swift 6 language mode (strict concurrency)

### 3.2 Manual Xcode (no Tuist)

Guide user through Xcode:
1. File → New → Target → watchOS → App
2. Set lifecycle: SwiftUI App
3. Bundle ID: `{ios-bundle-id}.watchkitapp`
4. Deployment target: watchOS 11.0
5. Embed in iOS app target

### 3.3 Verify Target

```bash
xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' build
```

Must exit 0 before proceeding.

## Step 4: WKApplication Entry Point

Create watch app entry point:

```swift
import SwiftUI

@main
struct WatchApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
```

Create initial `ContentView.swift`:

```swift
import SwiftUI

struct ContentView: View {
    var body: some View {
        NavigationStack {
            Text("Hello from Watch")
                .font(.headline)
        }
    }
}
```

## Step 5: WatchConnectivity Setup

Create `WatchSessionManager.swift` in shared or watch target:

```swift
import WatchConnectivity

@Observable
final class WatchSessionManager: NSObject, WCSessionDelegate {
    static let shared = WatchSessionManager()

    private(set) var isReachable = false
    private(set) var receivedContext: [String: Any] = [:]

    private override init() {
        super.init()
    }

    func activate() {
        guard WCSession.isSupported() else { return }
        let session = WCSession.default
        session.delegate = self
        session.activate()
    }

    // MARK: - WCSessionDelegate

    func session(
        _ session: WCSession,
        activationDidCompleteWith activationState: WCSessionActivationState,
        error: Error?
    ) {
        if let error {
            print("WCSession activation failed: \(error.localizedDescription)")
        }
    }

    func session(
        _ session: WCSession,
        didReceiveApplicationContext applicationContext: [String: Any]
    ) {
        receivedContext = applicationContext
    }

    func sessionReachabilityDidChange(_ session: WCSession) {
        isReachable = session.isReachable
    }
}
```

On iOS side, add matching `WCSessionDelegate` with:
- `sessionDidBecomeInactive(_:)` and `sessionDidDeactivate(_:)` (required on iOS)
- `updateApplicationContext(_:)` for pushing data to watch

Register with Factory DI if the project uses it.

## Step 6: Shared Dependencies

Add shared SPM packages accessible by both iOS and watch targets:
- **Factory** — DI for watch view models
- Any shared model packages (use a shared Swift package or framework target)

Create shared model target or package if not already present:
- `SharedModels/` — data types used by both iOS and watch
- Ensure models conform to `Codable` for WCSession transfer

## Step 7: File Structure

Create the watch source directory:
```
WatchApp/
├── Sources/
│   ├── App/
│   │   └── WatchApp.swift          # @main entry point
│   ├── Features/
│   │   └── Home/
│   │       └── HomeView.swift      # Initial screen
│   ├── Services/
│   │   └── WatchSessionManager.swift
│   └── Shared/
│       └── (symlink or reference to SharedModels)
├── Resources/
│   └── Assets.xcassets/
│       └── AppIcon.appiconset/
└── Tests/
    └── WatchAppTests/
```

## Step 8: CLAUDE.md Update

Add watch build commands to CLAUDE.md:

```markdown
## Watch Build Commands
- Build watch app: xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' build
- Test watch app: xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' test
- Watch target requires iOS companion to be built first
```

## Step 9: Verify

Build the watch target on simulator:
```bash
xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' build
```

Report what was created:
- watchOS target added
- WKApplication entry point created
- WatchConnectivity session manager scaffolded
- Shared dependencies linked
- CLAUDE.md updated with watch commands
