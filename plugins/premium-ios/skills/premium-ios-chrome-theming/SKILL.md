---
name: premium-ios-chrome-theming
description: Use when theming native SwiftUI chrome (nav bars, tab bars, toolbars, lists, forms, sheets, tint) with design system tokens. Triggers on 'theme navigation bar', 'customize tab bar colors', 'apply design system to chrome', 'list background color', 'toolbar appearance', 'app tint color', 'default SwiftUI looks too plain'
---

# SwiftUI Chrome Theming

Applies your design system tokens to all native SwiftUI chrome — navigation bars, tab bars, toolbars, lists, forms, sheets, and global tint — **without replacing native controls**. This preserves Liquid Glass on iOS 26+ while making the app look cohesive.

## Core Principle

Native SwiftUI controls get free Liquid Glass, accessibility, and platform behavior. This skill themes them using environment values, appearance proxies, and view modifiers — never by wrapping or replacing them with custom views.

## How to Use

1. **Read `references/native-chrome-theming.md`** for full implementation code
2. **Apply `ChromeThemingModifier`** at the app root (inside `ThemeProvider`)
3. **Configure per-screen overrides** where needed (e.g., transparent nav bar on hero screens)

## What Gets Themed

| Chrome Element | Theming Method | Token Used |
|---|---|---|
| Global tint | `.tint(colors.primary)` | `colors.primary` |
| Navigation bar title | `UINavigationBarAppearance` + custom font | `TypographyTokens.headingH3` |
| Navigation bar background | `.toolbarBackground()` | `colors.surface` |
| Large title | `UINavigationBarAppearance.largeTitleTextAttributes` | `TypographyTokens.headingH1` |
| Tab bar tint | `.tint()` on `TabView` | `colors.primary` |
| Toolbar items | `.tint()` propagation | `colors.primary` |
| List background | `.scrollContentBackground(.hidden)` + `.background()` | `colors.background` |
| List row background | `.listRowBackground()` | `colors.surface` |
| Form/grouped sections | `.scrollContentBackground(.hidden)` | `colors.background` |
| Sheet background | `.presentationBackground()` | `colors.surface` |
| Sheet drag indicator | `.presentationDragIndicator(.visible)` | automatic |
| Search bar tint | `.tint()` propagation | `colors.primary` |
| Alert/dialog tint | `.tint()` propagation | `colors.primary` |
| Scroll edge | `.toolbarBackground(.hidden, for: .navigationBar)` | transparent on scroll |
| Status bar | `.preferredColorScheme()` via ThemeManager | automatic per theme |

## ChromeThemingModifier (apply once at root)

```swift
struct ChromeThemingModifier: ViewModifier {
    @Environment(\.colors) private var colors

    func body(content: Content) -> some View {
        content
            .tint(colors.primary)
            .onAppear { configureGlobalAppearance() }
    }

    private func configureGlobalAppearance() {
        // Navigation bar
        let navAppearance = UINavigationBarAppearance()
        navAppearance.configureWithDefaultBackground()
        navAppearance.titleTextAttributes = [
            .foregroundColor: UIColor(colors.foreground)
        ]
        navAppearance.largeTitleTextAttributes = [
            .foregroundColor: UIColor(colors.foreground)
        ]
        UINavigationBar.appearance().standardAppearance = navAppearance
        UINavigationBar.appearance().scrollEdgeAppearance = navAppearance
        UINavigationBar.appearance().tintColor = UIColor(colors.primary)

        // Tab bar
        let tabAppearance = UITabBarAppearance()
        tabAppearance.configureWithDefaultBackground()
        UITabBar.appearance().standardAppearance = tabAppearance
        UITabBar.appearance().scrollEdgeAppearance = tabAppearance
        UITabBar.appearance().tintColor = UIColor(colors.primary)

        // Toolbar
        let toolbarAppearance = UIToolbarAppearance()
        toolbarAppearance.configureWithDefaultBackground()
        UIToolbar.appearance().standardAppearance = toolbarAppearance
        UIToolbar.appearance().scrollEdgeAppearance = toolbarAppearance
    }
}

extension View {
    func chromeTheming() -> some View {
        modifier(ChromeThemingModifier())
    }
}
```

## App Root Integration

```swift
struct ThemeProvider<Content: View>: View {
    @State private var themeManager = ThemeManager()
    let content: () -> Content

    var body: some View {
        content()
            .environment(\.colors, themeManager.colorTokens)
            .environment(themeManager)
            .preferredColorScheme(themeManager.currentTheme.colorScheme)
            .chromeTheming()  // ← add this
            .onAppear { themeManager.restoreFromDefaults() }
    }
}
```

## Per-Screen Overrides

See `references/native-chrome-theming.md` for:
- Transparent nav bar on hero/detail screens
- Custom list section styling
- Themed sheet presentations
- Custom font in navigation titles
- Inline vs large title switching
- Themed `.searchable()` appearance

## Anti-Patterns

- Setting `UINavigationBar.appearance()` without `configureWithDefaultBackground()` — breaks Liquid Glass
- Using `.toolbarBackground(.visible)` with a solid color — hides Liquid Glass
- Hardcoding `UIColor.white` / `UIColor.black` — doesn't adapt to themes
- Calling appearance proxies outside of `.onAppear` — may not apply consistently
- Using `.scrollContentBackground(.hidden)` without adding `.background()` — leaves transparent gap
