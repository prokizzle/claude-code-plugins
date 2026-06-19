# macOS Menu Bar & Menus

Reference for menu bar apps, keyboard shortcuts, NSMenu, and system integration on macOS Tahoe.

## MenuBarExtra (Menu Bar-Only Apps)

### SwiftUI MenuBarExtra Scene

```swift
@main
struct StatusBarApp: App {
    var body: some Scene {
        MenuBarExtra("My Status", systemImage: "circle.fill") {
            StatusView()
        }
        .menuBarExtraStyle(.window) // Rich SwiftUI panel
    }
}
```

Styles:
- `.menu` — Standard dropdown menu (simple actions)
- `.window` — Popover panel with full SwiftUI content (rich UI)

### Menu Bar Icon

Use SF Symbols or custom template images:

```swift
MenuBarExtra("Status", image: "custom-template-icon") { ... }
// Template images auto-adapt to light/dark menu bar
```

### Menu Bar + Main Window

An app can have both a menu bar presence and windows:

```swift
@main
struct HybridApp: App {
    var body: some Scene {
        WindowGroup { MainContentView() }

        MenuBarExtra("Quick Access", systemImage: "bolt.fill") {
            QuickAccessView()
        }
        .menuBarExtraStyle(.window)
    }
}
```

## NSMenu and NSMenuItem (AppKit)

### Building Menus Programmatically

```swift
let menu = NSMenu(title: "Actions")

let item = NSMenuItem(title: "Do Thing", action: #selector(doThing), keyEquivalent: "t")
item.keyEquivalentModifierMask = [.command, .shift]
menu.addItem(item)

menu.addItem(.separator())

let submenu = NSMenu(title: "More")
let moreItem = NSMenuItem(title: "More Actions", action: nil, keyEquivalent: "")
moreItem.submenu = submenu
menu.addItem(moreItem)
```

### Menu Icons (Tahoe Change)

In macOS Tahoe, menu item icons appear on the **leading edge**, consistent with iOS:

```swift
let item = NSMenuItem(title: "New File", action: #selector(newFile), keyEquivalent: "n")
item.image = NSImage(systemSymbolName: "doc.badge.plus", accessibilityDescription: "New file")
```

This is a Tahoe design change — icons are now consistently positioned across iOS and macOS.

## Keyboard Shortcuts

### SwiftUI .keyboardShortcut()

```swift
Button("Save") { save() }
    .keyboardShortcut("s", modifiers: .command)

Button("Delete") { delete() }
    .keyboardShortcut(.delete, modifiers: .command)

Button("Preferences") { openPreferences() }
    .keyboardShortcut(",", modifiers: .command)
```

### .commands {} on Scene

Define app-level keyboard commands in the menu bar:

```swift
WindowGroup { ContentView() }
    .commands {
        CommandGroup(replacing: .newItem) {
            Button("New Project") { newProject() }
                .keyboardShortcut("n", modifiers: .command)
        }
        CommandGroup(after: .sidebar) {
            Button("Toggle Inspector") { toggleInspector() }
                .keyboardShortcut("i", modifiers: [.command, .option])
        }
        CommandMenu("Tools") {
            Button("Run Analysis") { runAnalysis() }
                .keyboardShortcut("r", modifiers: [.command, .shift])
        }
    }
```

### Standard Shortcuts to Implement

| Shortcut | Action | Required? |
|----------|--------|-----------|
| Cmd+N | New document/item | If document-based |
| Cmd+O | Open | If file-based |
| Cmd+S | Save | If editable content |
| Cmd+Z / Cmd+Shift+Z | Undo/Redo | If editable |
| Cmd+, | Preferences/Settings | Always (use Settings scene) |
| Cmd+Q | Quit | Automatic |
| Cmd+W | Close window | Automatic |
| Cmd+M | Minimize | Automatic |
| Cmd+F | Find | If searchable content |
| Cmd+C/V/X | Copy/Paste/Cut | Automatic for text fields |

## Spotlight Integration

Index app content for Spotlight search:

```swift
import CoreSpotlight

let item = CSSearchableItem(
    uniqueIdentifier: "doc-123",
    domainIdentifier: "com.example.documents",
    attributeSet: attributeSet
)
CSSearchableIndex.default().indexSearchableItems([item])
```

Axiom skill: `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` for latest Spotlight and App Intents integration.

## Services Menu

Register services for system-wide text/data processing:

In Info.plist, declare `NSServices` with:
- `NSMessage` — selector to invoke
- `NSPortName` — app name
- `NSSendTypes` / `NSReturnTypes` — pasteboard types

## System Settings Integration

For apps that configure system behavior, link to relevant System Settings pane:

```swift
NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security")!)
```

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — MenuBarExtra, .commands, keyboard shortcut APIs
- `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` — Menu bar transparency and glass effects in Tahoe
