# watchOS Configure

Set up signing, capabilities, entitlements, and complication families for the watchOS target. Detection-first: only configures what needs work.

## Step 1: Detection

Scan for `⚠ needs-work` items in configuration areas:
- Code signing status
- Capabilities and entitlements
- Complication family support
- Info.plist configuration

## Step 2: Code Signing

### 2.1 Verify Signing

Check watchOS target signing:
- Automatic signing enabled
- `DEVELOPMENT_TEAM` matches iOS companion target
- Bundle ID follows pattern: `{ios-bundle-id}.watchkitapp`
- Provisioning profile includes watchOS device capabilities

### 2.2 Fix Signing Issues

If signing is misconfigured:
1. Set `CODE_SIGN_STYLE = Automatic` on watch target
2. Match `DEVELOPMENT_TEAM` to iOS target
3. Ensure bundle ID hierarchy is correct
4. Verify Apple Developer account has watchOS App IDs registered

## Step 3: Capabilities

### 3.1 HealthKit (if health/fitness category)

Add HealthKit capability to watchOS target:
- Enable HealthKit in target capabilities
- Add `com.apple.developer.healthkit` to entitlements
- Add `com.apple.developer.healthkit.access` with required data types
- Add `NSHealthShareUsageDescription` and `NSHealthUpdateUsageDescription` to Info.plist

HealthKit data types to request (based on app category):
- **Fitness:** `HKQuantityType.workoutType()`, `.heartRate`, `.activeEnergyBurned`, `.stepCount`
- **Health:** `.bloodPressureSystolic`, `.bloodGlucose`, `.bodyMass`, `.oxygenSaturation`
- **Wellness:** `.mindfulSession`, `.sleepAnalysis`, `.heartRateVariabilitySDNN`

### 3.2 Background Modes

Add background modes capability:
- **Background App Refresh** — `WKApplicationRefreshBackgroundTask` for periodic updates
- **Workout Processing** — `WKWorkoutSessionDelegate` (if fitness category)
- **Background Audio** — only if media playback feature
- **Remote Notifications** — if push notifications needed

Entitlements keys:
```xml
<key>UIBackgroundModes</key>
<array>
    <string>fetch</string>
    <string>workout-processing</string>
</array>
```

### 3.3 App Groups

Add shared App Group:
- Group ID: `group.{bundle-id-prefix}`
- Must match iOS companion's App Group
- Required for sharing UserDefaults and files between iOS and watch

## Step 4: Complication Families

Select complication families based on app category. Load `references/design-patterns.md` for category guidance.

### 4.1 Recommended Families by Category

| Category | Primary Family | Secondary Family | Tertiary |
|----------|---------------|-----------------|----------|
| Fitness | `.accessoryCircular` (ring) | `.accessoryRectangular` (metrics) | `.accessoryCorner` |
| Health | `.accessoryCircular` (reading) | `.accessoryRectangular` (trend) | `.accessoryInline` |
| Productivity | `.accessoryRectangular` (task list) | `.accessoryCircular` (count) | `.accessoryInline` |
| Communication | `.accessoryCircular` (unread) | `.accessoryRectangular` (preview) | `.accessoryInline` |
| Navigation | `.accessoryRectangular` (next turn) | `.accessoryInline` (ETA) | — |
| Finance | `.accessoryRectangular` (balance) | `.accessoryCircular` (trend) | — |
| Media | `.accessoryRectangular` (now playing) | `.accessoryCircular` (play state) | `.accessoryInline` |
| Smart Home | `.accessoryCircular` (device state) | `.accessoryRectangular` (multi-device) | — |

### 4.2 Widget Extension Setup

If no widget extension target exists:
1. Add widget extension target to project
2. Set deployment target: watchOS 11.0
3. Configure with `@main` widget bundle
4. Add `TimelineProvider` stub for each supported family

## Step 5: Info.plist Configuration

Verify these keys in watch target Info.plist:

```xml
<!-- Required -->
<key>WKApplication</key>
<true/>

<!-- If using HealthKit -->
<key>NSHealthShareUsageDescription</key>
<string>$(PRODUCT_NAME) reads your health data to show metrics on your watch.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>$(PRODUCT_NAME) saves workout and health data from your watch.</string>

<!-- If using location -->
<key>NSLocationWhenInUseUsageDescription</key>
<string>$(PRODUCT_NAME) uses your location for navigation.</string>

<!-- If using microphone (dictation) -->
<key>NSMicrophoneUsageDescription</key>
<string>$(PRODUCT_NAME) uses the microphone for voice input.</string>
```

## Step 6: Deployment Target

Verify watchOS deployment target:
- Minimum: watchOS 11.0
- Rationale: watchOS 11 adds SwiftUI improvements, new widget families, and performance APIs
- If project currently targets lower, recommend upgrade with migration notes

## Step 7: Verify

Build the watch target to confirm configuration:
```bash
xcodebuild -scheme <WatchScheme> -destination 'platform=watchOS Simulator,name=Apple Watch Series 10 (46mm)' build
```

**Gate:** Build succeeds with all capabilities and entitlements configured.

Report what was configured:
- Code signing status
- Capabilities enabled (HealthKit, Background Modes, App Groups)
- Complication families selected
- Entitlements added
- Info.plist updated
