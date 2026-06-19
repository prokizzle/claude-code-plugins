# macOS AppKit + SwiftUI Integration

Reference for AppKit/SwiftUI interop, Liquid Glass adoption, and scene bridging on macOS Tahoe.

## Scene Bridging: AppKit <-> SwiftUI

### NSHostingView in AppKit

Embed SwiftUI views inside AppKit containers (Interface Builder or programmatic):

```swift
let hostingView = NSHostingView(rootView: MySwiftUIView())
hostingView.translatesAutoresizingMaskIntoConstraints = false
parentView.addSubview(hostingView)
```

Use for: incremental SwiftUI adoption in existing AppKit apps. Each NSHostingView is an island.

### NSViewRepresentable in SwiftUI

Bridge AppKit controls into SwiftUI when no SwiftUI equivalent exists:

```swift
struct MyAppKitView: NSViewRepresentable {
    func makeNSView(context: Context) -> NSTextField { ... }
    func updateNSView(_ nsView: NSTextField, context: Context) { ... }
}
```

### NSGestureRecognizerRepresentable

Bridge AppKit gesture recognizers into SwiftUI views (macOS Tahoe):

```swift
struct PanGesture: NSGestureRecognizerRepresentable {
    func makeNSGestureRecognizer(context: Context) -> NSPanGestureRecognizer { ... }
    func handleNSGestureRecognizerAction(_ recognizer: NSPanGestureRecognizer, context: Context) { ... }
}
```

Use for: custom drag, pan, rotation, or pressure gestures not available in SwiftUI natively.

Axiom skill: `npx skills use CharlesWiltgen/Axiom@axiom-uikit-bridging` for comprehensive bridging patterns.

## NSSplitViewController

### Glass Sidebar

Sidebar pane automatically adopts Liquid Glass in Tahoe — floats above content:

```swift
let splitVC = NSSplitViewController()
splitVC.splitViewItems = [sidebarItem, contentItem]
// Sidebar gets glass treatment automatically
```

In SwiftUI, use `NavigationSplitView`:

```swift
NavigationSplitView {
    SidebarView() // Glass automatically applied
} detail: {
    DetailView()
}
```

### Inspector Pane

Inspector pane uses edge-to-edge glass (different from sidebar floating glass):

```swift
NavigationSplitView {
    SidebarView()
} detail: {
    DetailView()
        .inspector(isPresented: $showInspector) {
            InspectorView() // Edge-to-edge glass
        }
}
```

### NSBackgroundExtensionView

Extend content under the glass sidebar for a seamless look:

```swift
let backgroundExtension = NSBackgroundExtensionView()
backgroundExtension.edge = .minX // Under leading sidebar
contentView.addSubview(backgroundExtension)
```

## Liquid Glass

### NSToolbar (Auto-Adopted)

NSToolbar adopts Liquid Glass automatically in Tahoe. No code changes needed for standard toolbars.

### NSGlassEffectView for Custom Glass

Apply Liquid Glass to custom views beyond toolbar/sidebar:

```swift
let glassView = NSGlassEffectView()
glassView.material = .sidebar // or .titlebar, .menu
parentView.addSubview(glassView)
```

In SwiftUI:

```swift
MyView()
    .glassEffect()
```

Axiom skills: `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` for full Liquid Glass API reference, `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` for SwiftUI 26 features.

### Removing Old Materials

Replace deprecated material effects with Liquid Glass:

| Old Pattern | New Pattern |
|-------------|-------------|
| `.background(.ultraThinMaterial)` | `.glassEffect()` |
| `.background(.regularMaterial)` | `.glassEffect()` |
| `NSVisualEffectView` with `.behindWindow` | `NSGlassEffectView` |
| Custom blur + vibrancy | `NSGlassEffectView` with material |

## NSItemBadge API

Add badges to toolbar items:

```swift
toolbarItem.badge = NSItemBadge(count: 3)
// or
toolbarItem.badge = NSItemBadge(string: "New")
```

## Control Density

### prefersCompactControlSizeMetrics

Opt into compact control sizing for information-dense interfaces:

```swift
window.contentView?.prefersCompactControlSizeMetrics = true
```

### Control Shape Changes (Tahoe)

| Size | Shape |
|------|-------|
| mini, small, regular, medium | Rounded rectangle |
| large, extraLarge | Capsule |

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — Full SwiftUI 26 API surface (Liquid Glass, new modifiers, window APIs)
- `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` — Liquid Glass design system (materials, tinting, layering rules)
- `npx skills use CharlesWiltgen/Axiom@axiom-uikit-bridging` — NSViewRepresentable, NSHostingView, gesture bridging patterns
