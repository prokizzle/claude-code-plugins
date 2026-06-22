# iPad Windowing & Multitasking — iPadOS 26

## iPadOS 26 Windowing System

### Free-Form Windows

iPadOS 26 brings macOS-style free-form windows to iPad (Apple Silicon required). Apps automatically gain:
- **Traffic light buttons** — close (red), minimize (yellow), full-screen (green)
- **Window memory** — apps reopen at same size and position
- **Up to 12 simultaneous windows** on Apple Silicon iPads
- **Exposé** — swipe up to see all app windows
- **Stage Manager** — groups windows into workspaces

No opt-in needed. Remove any `UIRequiresFullscreen = YES` from Info.plist (deprecated in iPadOS 26). Ensure your layout handles arbitrary sizes down to ~320pt width.

### Tiling Options

| Layout | Description |
|--------|-------------|
| 2-app side-by-side | 50/50 or 60/40 split |
| 3-app | One large + two stacked |
| 4-quadrant | Four equal quadrants |
| Full screen | Single app fills display |

### Window Lifecycle & Multi-Window

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
        WindowGroup("Detail", id: "detail", for: UUID.self) { $id in
            DetailView(itemID: id)
        }
    }
}

// Open a new window programmatically
@Environment(\.openWindow) private var openWindow
openWindow(id: "detail", value: item.id)
```

### Resize Handling

```swift
// Prefer ViewThatFits over manual breakpoints
ViewThatFits {
    WideLayout()    // >700pt
    RegularLayout() // >400pt
    CompactLayout() // <400pt
}
```

Test after removing `UIRequiresFullscreen`: arbitrary sizes, portrait/landscape at any size, rapid resize gestures.

## Menu Bar — .commands API

iPadOS 26 gives iPad apps the same menu bar as macOS.

```swift
WindowGroup { ContentView() }
.commands {
    CommandGroup(replacing: .newItem) {
        Button("New Document") { createDocument() }
            .keyboardShortcut("n", modifiers: .command)
    }
    CommandMenu("View") {
        Button("Toggle Sidebar") { toggleSidebar() }
            .keyboardShortcut("s", modifiers: [.command, .option])
        Divider()
        Button("Zoom In") { zoomIn() }
            .keyboardShortcut("+", modifiers: .command)
        Button("Zoom Out") { zoomOut() }
            .keyboardShortcut("-", modifiers: .command)
    }
}
```

Define `.keyboardShortcut` on every primary action — they appear in the discoverability overlay (hold Cmd).

## NavigationSplitView Column Adaptation

```swift
NavigationSplitView(columnVisibility: $columnVisibility) {
    SidebarView()
} content: {
    ContentListView()
} detail: {
    DetailView()
}
.navigationSplitViewStyle(.balanced)
// Full width → 3 columns | Medium → 2 columns | Compact → stack
```

Persist sidebar state and support programmatic toggle:

```swift
@SceneStorage("sidebarVisibility")
private var columnVisibility: NavigationSplitViewVisibility = .all

@Environment(\.dismissColumn) private var dismissColumn
Button("Hide Sidebar") { dismissColumn(.sidebar) }
```

## External Display Support

```swift
// Dedicated external display window
WindowGroup("Presentation", id: "presentation") {
    PresentationView()
}
.defaultSize(width: 1920, height: 1080)
```

- Show presentation/reference content on external display, controls on iPad
- Increase information density for the larger canvas
- Never mirror 1:1 — use external display for extended content
- Support higher resolutions without blurry upscaling

## Pointer & Trackpad Interaction

```swift
// Custom hover for non-button elements
Text("Hoverable Item")
    .onHover { isHovered in /* update state */ }

// Built-in hover effect styles
.hoverEffect(.lift)       // Default for buttons
.hoverEffect(.highlight)  // Subtle glow
.hoverEffect(.automatic)  // System decides
```

- Minimum hit target: 44x44pt (touch) — pointer users expect tighter spacing
- Use `.contentShape(Rectangle())` to expand tappable area without expanding visual size
- Hover states are mandatory for all interactive elements

## Drag and Drop Between Windows

```swift
// Draggable item (requires Transferable)
Text(item.title).draggable(item)

// Drop destination
List { ... }
    .dropDestination(for: MyItem.self) { items, location in
        addItems(items); return true
    }

// Transferable conformance
struct MyItem: Transferable {
    static var transferRepresentation: some TransferRepresentation {
        CodableRepresentation(contentType: .data)
    }
}
```

- Support drag between own app windows and to/from other apps
- Show drop previews and animate insertion at drop point

## Stage Manager Considerations

- Handle being in a workspace with other apps
- Never assume full-screen availability
- Respect the user's window arrangement
- Pause non-essential work when minimized

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-layout` — ViewThatFits, GeometryReader, adaptive grids, size classes
- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — SwiftUI 26 APIs including `.commands`, window management
- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-nav` — NavigationSplitView, column management, programmatic navigation
- `npx skills use CharlesWiltgen/Axiom@axiom-hig` — iPad HIG: pointing device, multitasking, keyboard shortcuts, layout margins
