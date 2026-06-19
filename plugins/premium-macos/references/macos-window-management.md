# macOS Window Management

Reference for NSWindow, NSSplitView, WindowGroup, MenuBarExtra, and window lifecycle on macOS Tahoe.

## NSWindow Management

### Resize and Positioning

```swift
window.setContentSize(NSSize(width: 800, height: 600))
window.center()
window.minSize = NSSize(width: 400, height: 300)
window.maxSize = NSSize(width: 1600, height: 1200)
```

### Window Resize Anchor (Tahoe)

Control the animation origin when resizing windows programmatically:

```swift
ContentView()
    .windowResizeAnchor(.topLeading) // Resize expands from top-left
```

### Synchronized Window Resize Animations

Animate content layout changes in sync with window resize:

```swift
withAnimation(.smooth) {
    window.setContentSize(newSize)
}
```

### Traffic Lights (Close/Minimize/Zoom)

Customize or hide window buttons:

```swift
window.standardWindowButton(.closeButton)?.isHidden = true
window.standardWindowButton(.miniaturizeButton)?.isEnabled = false
window.titlebarAppearsTransparent = true
window.titleVisibility = .hidden
```

### Full Screen

```swift
window.collectionBehavior = [.fullScreenPrimary]
window.toggleFullScreen(nil)
```

## NSSplitView Layout

### Sidebar (Glass, Floats Above Content)

In Tahoe, sidebar panes adopt Liquid Glass and float above the content area. The glass effect is automatic for standard NSSplitViewController sidebars.

### Inspector (Edge-to-Edge Glass)

Inspector panes use edge-to-edge glass, distinct from sidebar floating glass. Use `.inspector()` modifier in SwiftUI.

### Transparent Menu Bar (Tahoe)

The menu bar in Tahoe is transparent, blending with the desktop. Apps should not assume an opaque menu bar background.

## SwiftUI Window APIs

### WindowGroup

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .defaultSize(width: 800, height: 600)
        .defaultPosition(.center)
    }
}
```

### Multi-Window Apps

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup("Main", id: "main") {
            ContentView()
        }
        WindowGroup("Detail", id: "detail", for: Item.ID.self) { $itemId in
            DetailView(itemId: itemId)
        }
    }
}
```

Open new windows programmatically:

```swift
@Environment(\.openWindow) private var openWindow
// ...
openWindow(id: "detail", value: item.id)
```

### Window State Persistence

SwiftUI persists window position and size automatically per WindowGroup. For custom state:

```swift
WindowGroup {
    ContentView()
}
.defaultSize(width: 800, height: 600)
.windowResizability(.contentSize) // or .contentMinSize, .automatic
```

### MenuBarExtra (Menu Bar Apps)

```swift
@main
struct MyMenuBarApp: App {
    var body: some Scene {
        MenuBarExtra("Status", systemImage: "star.fill") {
            MenuBarContentView()
        }
        .menuBarExtraStyle(.window) // Popover-style panel
        // or .menuBarExtraStyle(.menu) // Standard menu dropdown
    }
}
```

### Settings Scene

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }

        Settings {
            SettingsView()
        }
    }
}
```

Opens via app menu > Settings (Cmd+,).

### Keyboard Shortcuts via .commands

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
            .commands {
                CommandGroup(after: .newItem) {
                    Button("New Document") { createDocument() }
                        .keyboardShortcut("n", modifiers: [.command])
                }
                CommandMenu("View") {
                    Button("Toggle Sidebar") { toggleSidebar() }
                        .keyboardShortcut("s", modifiers: [.command, .option])
                }
            }
    }
}
```

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — WindowGroup APIs, window modifiers, MenuBarExtra
- `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` — Sidebar/inspector glass behavior, toolbar glass
