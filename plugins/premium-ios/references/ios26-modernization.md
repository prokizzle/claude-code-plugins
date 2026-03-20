# iOS 26 Modernization Rules

Minimum deployment target: **iOS 26**. All premium-ios projects target iOS 26+ exclusively. No backwards compatibility shims, no `if #available` guards for iOS 26 APIs.

Shared by create (use modern APIs), refactor (migrate old patterns), and audit (flag violations).

## Deprecated → Modern Mapping

### Must Remove (Deprecated in iOS 26)

| Deprecated | Replacement | Axiom Skill |
|-----------|-------------|-------------|
| `UIRequiresFullscreen` in Info.plist | Remove entirely — iPad apps must support resizable windows | `axiom-swiftui-layout` |
| `presentationBackground` on sheets | Remove — Liquid Glass material is automatic | `axiom-liquid-glass` |
| Hardcoded control heights | Remove — use automatic sizing or `.controlSize()` | `axiom-hig` |
| Manual `animatableData` property | `@Animatable` macro + `@AnimatableIgnored` | `axiom-swiftui-animation-ref` |
| Extra backgrounds behind toolbar areas | Remove — Liquid Glass handles this | `axiom-liquid-glass` |
| Section header uppercase styling | Remove — no longer auto-uppercased, use title case | `axiom-hig` |

### Must Migrate (Old Patterns → iOS 26 Patterns)

| Old Pattern | iOS 26 Pattern | Axiom Skill |
|------------|----------------|-------------|
| `@StateObject` | `@State` (with `@Observable`) | `axiom-swiftui-architecture` |
| `@ObservableObject` / `@Published` | `@Observable` macro | `axiom-swiftui-architecture` |
| `ObservableObject` protocol | `@Observable` macro | `axiom-swiftui-architecture` |
| `@EnvironmentObject` | `@Environment` (with `@Observable`) | `axiom-swiftui-architecture` |
| WKWebView + UIViewRepresentable | SwiftUI `WebView` / `WebPage` | `axiom-ios-ui` |
| UITextView + UIViewRepresentable | `TextEditor(text: $attributedString)` | `axiom-ios-ui` |
| `.safeAreaInset()` for sticky bars | `.safeAreaBar(edge:)` + `.scrollEdgeEffectStyle()` | `axiom-swiftui-26-ref` |
| `.animation(.default)` / `.easeInOut` | Custom spring curves, `@Animatable` | `axiom-swiftui-animation-ref` |
| `.strings` / `.stringsdict` files | String Catalogs (`.xcstrings`) | `axiom-localization` |
| Core Data | SwiftData (`@Model`, `@Query`) | `axiom-swiftdata` |
| `NSPersistentContainer` | `ModelContainer` + `ModelContext` | `axiom-swiftdata` |
| Manual toolbar layout | `ToolbarSpacer`, `ToolbarItemGroup`, toolbar morphing | `axiom-swiftui-26-ref` |
| `DispatchQueue.main.async` | `@MainActor` isolation | `axiom-ios-concurrency` |
| Manual `Sendable` workarounds | Swift 6 compile-time data race safety | `axiom-ios-concurrency` |

### Must Adopt (New iOS 26 APIs)

| Feature | API | Axiom Skill |
|---------|-----|-------------|
| Liquid Glass | `.glassEffect()`, `GlassEffectContainer`, `glassEffectID` | `axiom-liquid-glass` |
| Glass buttons | `GlassButtonStyle(.clear/.glass/.tint)` (iOS 26.1+) | `axiom-liquid-glass` |
| System button roles | `Button(role: .close)`, `Button(role: .confirm)` | `axiom-swiftui-26-ref` |
| Extra large controls | `.controlSize(.extraLarge)` | `axiom-swiftui-26-ref` |
| Button sizing | `.buttonSizing(.fit/.stretch/.flexible)` | `axiom-swiftui-26-ref` |
| Compact search | `.searchToolbarBehavior(.minimize)` | `axiom-swiftui-26-ref` |
| Safe area bars | `.safeAreaBar(edge:)` + `.scrollEdgeEffectStyle(.soft/.hard)` | `axiom-swiftui-26-ref` |
| In-app browser | `openURL(url, prefersInApp: true)` | `axiom-swiftui-26-ref` |
| Toolbar morphing | Per-view `.toolbar {}` inside NavigationStack + `toolbar(id:)` | `axiom-swiftui-26-ref` |
| `DefaultToolbarItem` | Reposition system items (search) in toolbar layout | `axiom-swiftui-26-ref` |
| Slider ticks | `SliderTick`, `SliderTickContentForEach` | `axiom-swiftui-26-ref` |
| Multi-item drag | `.dragContainer(for:selection:)` + `.draggable(containerItemID:)` | `axiom-swiftui-26-ref` |
| iPad menu bar | `.commands { }` — swipe-down menu on iPad | `axiom-swiftui-26-ref` |
| iPad resizable windows | Support fluid resizing (remove UIRequiresFullscreen) | `axiom-swiftui-layout` |

## Detection Patterns

### Grep patterns for deprecated code:

```bash
# Old observation patterns
grep -r "@StateObject\|@ObservableObject\|@EnvironmentObject\|ObservableObject\|@Published" --include="*.swift"

# Old UIKit bridges that have SwiftUI replacements
grep -r "WKWebView\|UIViewRepresentable.*WKWebView\|UITextView" --include="*.swift"

# Deprecated plist keys
grep -r "UIRequiresFullscreen" --include="*.plist"

# Old sheet customization (conflicts with Liquid Glass)
grep -r "presentationBackground\|presentationCornerRadius" --include="*.swift"

# Old animation patterns
grep -r "animatableData\|AnimatablePair" --include="*.swift"

# Old localization
find . -name "*.strings" -o -name "*.stringsdict" | grep -v .xcstrings

# Old persistence
grep -r "NSPersistentContainer\|NSManagedObject\|import CoreData" --include="*.swift"

# Old concurrency
grep -r "DispatchQueue\.main\.\(async\|sync\)" --include="*.swift"

# Stock safe area insets that should be safeAreaBar
grep -r "\.safeAreaInset(" --include="*.swift"
```

### Grep patterns for missing iOS 26 adoption:

```bash
# Missing Liquid Glass
# Check: does the app have custom views that should use .glassEffect()?

# Missing toolbar morphing
# Check: is .toolbar {} on NavigationStack instead of per-view?

# Missing search minimization
# Check: .searchable without .searchToolbarBehavior(.minimize)
```
