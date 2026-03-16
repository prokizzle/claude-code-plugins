# Native SwiftUI Chrome Theming Reference

Applies design system tokens to all native SwiftUI chrome. Uses `@Environment(\.colors)` from `native-theme-engine.md`. iOS 17+.

---

## 1. Global Chrome Modifier (apply at app root)

```swift
struct ChromeThemingModifier: ViewModifier {
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content
            .tint(colors.primary)
            .onAppear { configureGlobalAppearance() }
    }

    private func configureGlobalAppearance() {
        configureNavigationBar()
        configureTabBar()
        configureToolbar()
    }

    private func configureNavigationBar() {
        let appearance = UINavigationBarAppearance()
        appearance.configureWithDefaultBackground() // preserves Liquid Glass on iOS 26
        appearance.titleTextAttributes = [
            .foregroundColor: UIColor(colors.foreground)
        ]
        appearance.largeTitleTextAttributes = [
            .foregroundColor: UIColor(colors.foreground)
        ]
        UINavigationBar.appearance().standardAppearance = appearance
        UINavigationBar.appearance().scrollEdgeAppearance = appearance
        UINavigationBar.appearance().compactAppearance = appearance
        UINavigationBar.appearance().tintColor = UIColor(colors.primary)
    }

    private func configureTabBar() {
        let appearance = UITabBarAppearance()
        appearance.configureWithDefaultBackground() // preserves Liquid Glass on iOS 26
        UITabBar.appearance().standardAppearance = appearance
        UITabBar.appearance().scrollEdgeAppearance = appearance
        UITabBar.appearance().tintColor = UIColor(colors.primary)
        UITabBar.appearance().unselectedItemTintColor = UIColor(colors.foregroundSecondary)
    }

    private func configureToolbar() {
        let appearance = UIToolbarAppearance()
        appearance.configureWithDefaultBackground()
        UIToolbar.appearance().standardAppearance = appearance
        UIToolbar.appearance().scrollEdgeAppearance = appearance
    }
}

extension View {
    func chromeTheming() -> some View {
        modifier(ChromeThemingModifier())
    }
}
```

## 2. Custom Fonts in Navigation Titles

```swift
struct CustomFontChromeModifier: ViewModifier {
    let fontFamily: String
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content.onAppear {
            let appearance = UINavigationBarAppearance()
            appearance.configureWithDefaultBackground()

            // Standard title
            if let titleFont = UIFont(name: fontFamily + "-Semibold", size: 17) {
                appearance.titleTextAttributes = [
                    .font: titleFont,
                    .foregroundColor: UIColor(colors.foreground)
                ]
            }

            // Large title
            if let largeTitleFont = UIFont(name: fontFamily + "-Bold", size: 34) {
                appearance.largeTitleTextAttributes = [
                    .font: largeTitleFont,
                    .foregroundColor: UIColor(colors.foreground)
                ]
            }

            UINavigationBar.appearance().standardAppearance = appearance
            UINavigationBar.appearance().scrollEdgeAppearance = appearance
        }
    }
}

extension View {
    func chromeFont(_ fontFamily: String) -> some View {
        modifier(CustomFontChromeModifier(fontFamily: fontFamily))
    }
}

// Usage:
ThemeProvider {
    ContentView()
}
.chromeTheming()
.chromeFont("Poppins")
```

## 3. Themed List / Form Backgrounds

Native `List` and `Form` have opaque backgrounds. Override them to use design tokens:

```swift
struct ThemedListModifier: ViewModifier {
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content
            .scrollContentBackground(.hidden)
            .background(colors.background)
    }
}

extension View {
    func themedList() -> some View {
        modifier(ThemedListModifier())
    }
}

// Usage:
List {
    Section("Account") {
        NavigationLink { ProfileView() } label: { Text("Profile") }
    }
}
.listStyle(.insetGrouped)
.themedList() // ← replaces default grey with colors.background
```

### Themed List Rows

```swift
struct ThemedRowModifier: ViewModifier {
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content
            .listRowBackground(colors.surface)
            .listRowSeparatorTint(colors.divider)
    }
}

extension View {
    func themedRow() -> some View {
        modifier(ThemedRowModifier())
    }
}

// Usage:
List {
    ForEach(items) { item in
        Text(item.title)
            .themedRow()
    }
}
.themedList()
```

## 4. Themed Sheet Presentations

```swift
struct ThemedSheetModifier: ViewModifier {
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content
            .presentationBackground(colors.surface)
            .presentationDragIndicator(.visible)
            .presentationCornerRadius(CornerRadius.xxl)
    }
}

extension View {
    func themedSheet() -> some View {
        modifier(ThemedSheetModifier())
    }
}

// Usage:
.sheet(isPresented: $showSettings) {
    SettingsView()
        .themedSheet()
        .presentationDetents([.medium, .large])
}
```

## 5. Transparent Nav Bar (Hero/Detail Screens)

For screens with a hero image or gradient header where the nav bar should be transparent on scroll-to-top:

```swift
struct TransparentNavModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .toolbarBackground(.hidden, for: .navigationBar)
            .toolbarColorScheme(.dark, for: .navigationBar) // light text on dark hero
    }
}

extension View {
    func transparentNav(darkContent: Bool = true) -> some View {
        modifier(TransparentNavModifier())
    }
}

// Usage (detail screen with hero image):
ScrollView {
    VStack(spacing: 0) {
        heroImage
            .frame(height: 300)
        content
            .padding(Spacing.lg)
    }
}
.navigationTitle("Detail")
.navigationBarTitleDisplayMode(.inline)
.transparentNav()
```

## 6. Themed Tab View

```swift
struct MainTabView: View {
    @Environment(\.colors) private var colors

    var body: some View {
        TabView {
            Tab("Home", systemImage: "house.fill") {
                NavigationStack { HomeView() }
            }
            Tab("Search", systemImage: "magnifyingglass") {
                NavigationStack { SearchView() }
            }
            Tab("Profile", systemImage: "person.fill") {
                NavigationStack { ProfileView() }
            }
        }
        .tint(colors.primary) // selected tab color
    }
}
```

## 7. Themed Searchable

`.searchable` inherits `.tint()` from the parent. Just ensure the parent has `.tint(colors.primary)`:

```swift
NavigationStack {
    ItemListView()
        .searchable(text: $searchText, prompt: "Search items")
        .navigationTitle("Items")
}
.tint(colors.primary) // search cursor, cancel button, suggestions all pick this up
```

## 8. Themed Alerts and Confirmation Dialogs

These also inherit `.tint()`:

```swift
.alert("Delete Item?", isPresented: $showDelete) {
    Button("Delete", role: .destructive) { delete() }
    Button("Cancel", role: .cancel) { }
} message: {
    Text("This action cannot be undone.")
}
// Destructive button is red by default. "Cancel" uses .tint color.
```

## 9. Dynamic Theme Switching

When the user changes themes at runtime, appearance proxies need re-application:

```swift
@Observable
final class ThemeManager {
    var currentTheme: Theme = .light {
        didSet { reapplyChrome() }
    }

    // ... existing code ...

    func reapplyChrome() {
        // Re-run appearance proxy configuration
        // This is called automatically if using .onChange in ChromeThemingModifier
    }
}
```

Update `ChromeThemingModifier` to react to theme changes:

```swift
struct ChromeThemingModifier: ViewModifier {
    @Environment(\.colors) private var colors
    @Environment(ThemeManager.self) private var themeManager

    func body(content: Content) -> some View {
        content
            .tint(colors.primary)
            .onChange(of: themeManager.currentTheme) {
                configureGlobalAppearance()
            }
            .onAppear { configureGlobalAppearance() }
    }

    // ... configureGlobalAppearance() same as §1 ...
}
```

## 10. Full App Root Example

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            ThemeProvider {
                MainTabView()
            }
        }
    }
}

struct ThemeProvider<Content: View>: View {
    @State private var themeManager = ThemeManager()
    let content: () -> Content

    var body: some View {
        content()
            .environment(\.colors, themeManager.colorTokens)
            .environment(themeManager)
            .preferredColorScheme(themeManager.currentTheme.colorScheme)
            .chromeTheming()
            .onAppear { themeManager.restoreFromDefaults() }
    }
}
```

## Liquid Glass Compatibility Notes

- `configureWithDefaultBackground()` is essential — it tells UIKit to use the system default, which becomes Liquid Glass on iOS 26. Using `configureWithOpaqueBackground()` or `configureWithTransparentBackground()` disables it.
- `.toolbarBackground(.visible, for: .navigationBar)` with a solid `ShapeStyle` replaces Liquid Glass with that color. Use `.hidden` for transparent or omit for default glass.
- `.tint()` is Liquid Glass-safe — it colors interactive elements without affecting the glass material.
- `.scrollContentBackground(.hidden)` removes the native list background but doesn't affect nav/tab bar glass.
