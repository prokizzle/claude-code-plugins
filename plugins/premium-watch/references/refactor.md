# watchOS Refactor

Improve existing watchOS code for architecture, battery efficiency, connectivity, and modern patterns. Detection-first: only refactors what needs work.

## Step 1: Detection

Scan using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Load anti-AI detection rules from `.premium/shared/detection-rules.md` (includes vibe-check-mcp signals and Factory Droids assessment). These identify AI-generated patterns, synthetic content, and low-effort output before refactoring begins.

Present findings:
```
Areas needing refactor:

  architecture:  ⚠ Logic in views, no DI
  connectivity:  ⚠ WCSession exists but no error handling
  glanceability: ⚠ Main screen has 6 metrics (limit is 4)

Already good:
  security:      ✓
  haptics:       ✓

Refactor all? Or pick areas.
```

## Step 2: MVI Migration

If architecture is `⚠`:

### 2.1 Watch-Simplified MVI

Watch view models should be simpler than iOS. The pattern:

```swift
// Model — lightweight, Codable for WCSession transfer
struct WorkoutState: Equatable {
    let elapsed: TimeInterval
    let heartRate: Int
    let calories: Double
    let isActive: Bool
}

// Intent — user actions
enum WorkoutIntent {
    case start
    case pause
    case resume
    case end
}

// Container (ViewModel) — @Observable, minimal
@Observable
final class WorkoutContainer {
    private(set) var state = WorkoutState(
        elapsed: 0, heartRate: 0, calories: 0, isActive: false
    )

    func send(_ intent: WorkoutIntent) {
        switch intent {
        case .start:
            state = WorkoutState(
                elapsed: 0, heartRate: 0, calories: 0, isActive: true
            )
        case .pause:
            state = WorkoutState(
                elapsed: state.elapsed,
                heartRate: state.heartRate,
                calories: state.calories,
                isActive: false
            )
        case .resume:
            state = WorkoutState(
                elapsed: state.elapsed,
                heartRate: state.heartRate,
                calories: state.calories,
                isActive: true
            )
        case .end:
            state = WorkoutState(
                elapsed: state.elapsed,
                heartRate: state.heartRate,
                calories: state.calories,
                isActive: false
            )
        }
    }
}

// View — pure rendering
struct WorkoutView: View {
    let container: WorkoutContainer

    var body: some View {
        VStack {
            Text(container.state.formatted)
                .font(WatchType.heroMetric)
            Button("Start") { container.send(.start) }
        }
    }
}
```

### 2.2 Migration Steps

1. Extract logic from views into `@Observable` containers
2. Make state structs `Equatable` for efficient diffing
3. Wire with Factory DI (`@Injected` in containers)
4. Keep containers under 100 lines (watch features are small)
5. Ensure all state mutations create new instances (immutability rule)

### 2.3 Old Pattern Detection

Replace these patterns:
- `@StateObject` → `@State` with `@Observable` class
- `@ObservableObject` → `@Observable`
- `@Published` → remove (not needed with `@Observable`)
- `@EnvironmentObject` → `@Environment` with `@Observable`

## Step 3: Battery-Conscious Patterns

### 3.1 Minimize Background Refresh

```swift
// BAD: Aggressive refresh
func scheduleRefresh() {
    WKApplication.shared().scheduleBackgroundRefresh(
        withPreferredDate: Date().addingTimeInterval(60),  // every minute
        userInfo: nil
    ) { _ in }
}

// GOOD: Conservative refresh
func scheduleRefresh() {
    WKApplication.shared().scheduleBackgroundRefresh(
        withPreferredDate: Date().addingTimeInterval(900), // every 15 minutes
        userInfo: nil
    ) { _ in }
}
```

Rules:
- Background refresh: minimum 15-minute intervals for non-workout apps
- During active workout: use `HKWorkoutSession` (system-managed power)
- Complication timeline: use `TimelineReloadPolicy.after(Date)` with appropriate intervals

### 3.2 Extended Runtime Sessions

Use `WKExtendedRuntimeSession` sparingly:
- **Allowed:** Active workout tracking, meditation timers, navigation
- **Not allowed:** Background data sync, polling APIs
- Maximum session: 1 hour for workout, 30 minutes for other

```swift
// Only start for legitimate extended use
let session = WKExtendedRuntimeSession()
session.delegate = self
session.start(at: Date())  // Start immediately for active task

// Always handle expiration
func extendedRuntimeSessionWillExpire(_ session: WKExtendedRuntimeSession) {
    // Save state, notify user, clean up
    saveWorkoutState()
    WatchHaptics.alertWarning()
}
```

### 3.3 Reduce Sensor Polling

- Heart rate: use `HKWorkoutSession` streaming (system-optimized)
- Location: `.reducedAccuracy` unless navigation
- Accelerometer: batch updates, don't poll continuously

## Step 4: Background Task Budget

### 4.1 WKApplicationRefreshBackgroundTask

The system grants limited background time. Use it wisely:

```swift
func handle(_ backgroundTasks: Set<WKRefreshBackgroundTask>) {
    for task in backgroundTasks {
        switch task {
        case let refreshTask as WKApplicationRefreshBackgroundTask:
            // Do minimal work: fetch latest data, update complications
            fetchLatestData { result in
                switch result {
                case .success(let data):
                    self.updateComplications(with: data)
                case .failure:
                    break // Don't retry immediately — wait for next schedule
                }
                // Always schedule next AND complete current
                self.scheduleNextRefresh()
                refreshTask.setTaskCompletedWithSnapshot(true)
            }

        case let snapshotTask as WKSnapshotRefreshBackgroundTask:
            snapshotTask.setTaskCompleted(
                restoredDefaultState: true,
                estimatedSnapshotExpiration: Date.distantFuture,
                userInfo: nil
            )

        default:
            task.setTaskCompletedWithSnapshot(false)
        }
    }
}
```

### 4.2 Budget Rules

- Complete background tasks quickly (< 15 seconds)
- Don't chain multiple network requests in a single background task
- Always call `setTaskCompleted` — failing to do so drains battery
- Schedule next refresh at end of current task, not at app launch

## Step 5: Connectivity Optimization

### 5.1 Batch WCSession Transfers

```swift
// BAD: Chatty individual messages
func syncTask(_ task: Task) {
    WCSession.default.sendMessage(["task": task.encoded()], replyHandler: nil)
}

// GOOD: Batched application context
func syncAllTasks(_ tasks: [Task]) {
    let context: [String: Any] = [
        "tasks": tasks.map { $0.encoded() },
        "lastSync": Date().timeIntervalSince1970
    ]
    try? WCSession.default.updateApplicationContext(context)
}
```

### 5.2 Transfer Method Selection

| Method | Use When | Delivery |
|--------|----------|----------|
| `updateApplicationContext` | Latest state snapshot | Coalesced, last-wins |
| `transferUserInfo` | Each update matters (transactions) | Queued, guaranteed |
| `sendMessage` | Real-time, phone reachable | Immediate, may fail |
| `transferFile` | Large data (images, exports) | Background, queued |

### 5.3 Offline Fallback

Always handle the disconnected case:

```swift
func fetchData() -> AppData {
    if WCSession.default.isReachable {
        // Request fresh data from phone
        requestFreshData()
    } else {
        // Use cached data — never show empty state
        return loadCachedData()
    }
}
```

Cache last-known data in `UserDefaults` (App Group shared container) so the watch always has something to display.

## Step 6: Verify

Run build and review:
```bash
xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' build
```

**Gate:** User reviews refactored code. Build succeeds.

Report what was refactored:
- Architecture migrations (old → new patterns)
- Battery optimizations applied
- Background task scheduling changes
- Connectivity improvements
- Lines of code reduced (watch code should be minimal)
