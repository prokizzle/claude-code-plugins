# watchOS Create

Design and build the watch app's visual and interaction layer. Loads category patterns, builds design tokens, complications, glance layouts, and haptic map.

## Step 1: Load Design Patterns

Read `references/design-patterns.md` and identify the app's primary category from product marketing context. If the app spans categories, pick the primary and note secondary patterns.

Present to user:
```
Category: {detected category}
Primary action: {from design-patterns}
Navigation pattern: {recommended}
Complication families: {from configure step}

Confirm or adjust?
```

## Step 2: Watch Design Tokens

### 2.1 Color Palette (High-Contrast)

Watch displays are small and OLED. Colors must:
- Be high-contrast against pure black (#000000) background
- Use saturated, bright variants (not pastel)
- Limit palette to 4–6 colors maximum
- Include semantic colors: `primary`, `secondary`, `success`, `warning`, `error`, `textPrimary`, `textSecondary`

Create `WatchColorTokens.swift`:
```swift
import SwiftUI

enum WatchColors {
    // Semantic
    static let primary = Color("WatchPrimary")        // Bright, saturated brand color
    static let secondary = Color("WatchSecondary")    // Complementary accent
    static let success = Color.green                   // Confirmation, completed
    static let warning = Color.yellow                  // Caution, approaching limit
    static let error = Color.red                       // Failure, error state

    // Text
    static let textPrimary = Color.white               // Primary text on black
    static let textSecondary = Color(.lightGray)       // Secondary text
    static let textTertiary = Color.gray               // Disabled, hint text

    // Surface
    static let surface = Color(.darkGray).opacity(0.3) // Card/container background
    static let divider = Color.gray.opacity(0.3)       // Separators
}
```

### 2.2 Sizing Grid

Watch sizes and their screen dimensions:

| Case Size | Screen Width | Usable Content Width |
|-----------|-------------|---------------------|
| 40mm | 162pt | ~148pt |
| 42mm | 176pt | ~162pt |
| 44mm | 184pt | ~170pt |
| 45mm | 198pt | ~184pt |
| 46mm | 208pt | ~194pt |
| 49mm (Ultra) | 205pt | ~191pt |

Spacing scale: 2, 4, 8, 12, 16, 20pt (keep tight — space is precious)

### 2.3 Corner Radius

- Cards/containers: 12pt (matches system card radius)
- Buttons: 10pt or capsule (`.capsule`)
- Small badges: 6pt

## Step 3: Typography

### 3.1 Font Selection

- **UI text:** SF Compact (system default on watchOS) — optimized for small screens
- **Display/hero numbers:** SF Rounded — friendlier for large metrics
- **Monospace numbers:** SF Mono or `.monospacedDigit()` — for timers, counters

### 3.2 Type Scale

| Role | Size | Weight | Font |
|------|------|--------|------|
| Hero metric | 72pt+ | `.bold` | SF Rounded |
| Large metric | 36–48pt | `.semibold` | SF Rounded |
| Title | 20pt | `.semibold` | SF Compact |
| Headline | 17pt | `.semibold` | SF Compact |
| Body | 15pt | `.regular` | SF Compact |
| Caption | 13pt | `.regular` | SF Compact |
| Minimum | 12pt | `.regular` | SF Compact |

**Hard rule:** Nothing below 12pt. If text doesn't fit at 12pt, it doesn't belong on the watch.

Create `WatchTypography.swift`:
```swift
import SwiftUI

enum WatchType {
    static let heroMetric = Font.system(size: 72, weight: .bold, design: .rounded)
    static let largeMetric = Font.system(size: 42, weight: .semibold, design: .rounded)
    static let title = Font.system(size: 20, weight: .semibold)
    static let headline = Font.system(size: 17, weight: .semibold)
    static let body = Font.system(size: 15)
    static let caption = Font.system(size: 13)
    static let minimum = Font.system(size: 12)

    // Monospaced for timers/counters
    static let timer = Font.system(size: 36, weight: .medium, design: .monospaced)
}
```

## Step 4: Complication Templates

For each supported complication family (from configure step), create a template:

### 4.1 Circular (`.accessoryCircular`)

Best for: single metric with gauge, progress ring, or icon + number

```swift
struct CircularComplication: View {
    let value: Double  // 0.0–1.0

    var body: some View {
        Gauge(value: value) {
            Text("\(Int(value * 100))")
                .font(WatchType.caption)
        }
        .gaugeStyle(.accessoryCircularCapacity)
        .tint(WatchColors.primary)
    }
}
```

### 4.2 Rectangular (`.accessoryRectangular`)

Best for: text + supporting info, multi-line data

```swift
struct RectangularComplication: View {
    let title: String
    let value: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(WatchType.caption)
                .foregroundStyle(WatchColors.textSecondary)
            Text(value)
                .font(WatchType.headline)
                .foregroundStyle(WatchColors.textPrimary)
            Text(subtitle)
                .font(WatchType.caption)
                .foregroundStyle(WatchColors.textSecondary)
        }
    }
}
```

### 4.3 Corner (`.accessoryCorner`)

Best for: gauge with label, typically circular arc

### 4.4 Inline (`.accessoryInline`)

Best for: single line of text with optional SF Symbol

## Step 5: Glance Layouts

Build per-screen layouts following the 1–4 metric rule: each watch screen shows 1 hero metric and at most 3 supporting values.

### 5.1 Single Metric Layout

```
┌─────────────────────┐
│                     │
│        156          │  ← hero (72pt)
│        BPM          │  ← unit label (13pt)
│                     │
│   Last: 2 min ago   │  ← context (13pt)
└─────────────────────┘
```

### 5.2 Metric + Supporting Layout

```
┌─────────────────────┐
│     02:34:15        │  ← hero (36pt timer)
│                     │
│  156 BPM   4.2 km  │  ← 2 supporting (15pt)
│   342 cal           │  ← 1 more supporting
│     [Pause]         │  ← action button
└─────────────────────┘
```

### 5.3 List Layout

```
┌─────────────────────┐
│  Section Title      │
│  ─────────────────  │
│  ☐ Item one        │
│  ☐ Item two        │
│  ☐ Item three      │
│  ☐ Item four       │  ← max 5 visible
│  ☐ Item five       │
└─────────────────────┘
```

### 5.4 Dashboard Layout

```
┌─────────────────────┐
│  [Tile 1] [Tile 2]  │  ← 2×2 grid
│  [Tile 3] [Tile 4]  │
│                     │
│   See All →         │
└─────────────────────┘
```

## Step 6: Haptic Map

Create `WatchHaptics.swift` mapping app actions to haptic types:

```swift
import WatchKit

enum WatchHaptics {
    static func play(_ type: WKHapticType) {
        WKInterfaceDevice.current().play(type)
    }

    // Convenience methods mapped to app actions
    static func actionSuccess() { play(.success) }
    static func actionFailed() { play(.failure) }
    static func navigationTick() { play(.click) }
    static func alertWarning() { play(.retry) }
    static func notificationReceived() { play(.notification) }
    static func thresholdCrossed(direction: Direction) {
        switch direction {
        case .up: play(.directionUp)
        case .down: play(.directionDown)
        }
    }
    static func sessionStarted() { play(.start) }
    static func sessionStopped() { play(.stop) }

    enum Direction {
        case up, down
    }
}
```

Document which app actions trigger which haptic in a comment block or table.

## Step 7: Navigation Structure

Based on category pattern from Step 1, implement navigation:

### Vertical Paging (≤3 screens)
```swift
TabView {
    MainMetricView()
    DetailView()
    SettingsView()
}
.tabViewStyle(.verticalPage)
```

### TabView (4–5 sections)
```swift
TabView {
    HomeView()
        .tabItem { Label("Home", systemImage: "house") }
    ActivityView()
        .tabItem { Label("Activity", systemImage: "flame") }
    SettingsView()
        .tabItem { Label("Settings", systemImage: "gear") }
}
```

### Hierarchical (deep content)
```swift
NavigationStack {
    List {
        NavigationLink("Workouts") { WorkoutListView() }
        NavigationLink("History") { HistoryView() }
        NavigationLink("Settings") { SettingsView() }
    }
    .navigationTitle("App Name")
}
```

## Step 8: Always-On Display

Implement AOD variant for main screen:
- Show last-known data (no loading states)
- Reduce color brightness to ~70%
- Remove animations
- Redact sensitive data
- Use `TimelineView(.everyMinute)` for time-dependent data

```swift
struct MainView: View {
    @Environment(\.isLuminanceReduced) var isAOD

    var body: some View {
        VStack {
            Text(isAOD ? "••••" : "$1,234")
                .font(WatchType.largeMetric)
                .opacity(isAOD ? 0.7 : 1.0)
        }
        .animation(isAOD ? nil : .default, value: someValue)
    }
}
```

## Gate

Present all design decisions to the user for review:
- Color palette with swatches
- Typography scale examples
- Complication previews per family
- Main screen glance layout
- Haptic map table
- Navigation structure diagram
- AOD behavior description

User confirms or adjusts before implementation proceeds.
