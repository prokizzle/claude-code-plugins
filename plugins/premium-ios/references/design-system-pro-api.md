# SwiftUI-Design-System-Pro API Reference

## Status and Risk Assessment

| Signal | Value | Risk |
|--------|-------|------|
| Repository | github.com/muhittincamdali/SwiftUI-Design-System-Pro | MIT license |
| Stars | 13 | Very low adoption |
| Contributors | 1 (solo developer) | Bus-factor risk |
| Latest release tag | v1.0.0 (Feb 2, 2026) | Only tag |
| v2.0.0 tag | MISSING | SPM `from: "2.0.0"` will FAIL |
| CI status | Failing on latest commit | Build may be broken |
| Last commit | Feb 4, 2026 | Recent but unstable |

**The `from: "2.0.0"` SPM instruction in the README is broken.** The v2.0 code exists only on `main` branch, not as a tagged release. Use `branch: "main"` instead, or pin to `from: "1.0.0"` for the stable (but incomplete) release.

### Fallback Strategy

If this library is unavailable or unmaintained, build your own token layer using the same patterns documented below. The token architecture (8pt grid, semantic colors, type scale) is well-designed and portable. See the "Build Your Own" section at the bottom.

## Installation

### SPM (working configuration)

```swift
// Tuist/Package.swift — use branch instead of broken version tag
.package(url: "https://github.com/muhittincamdali/SwiftUI-Design-System-Pro", branch: "main"),

// OR pin to the only existing tag (v1.0 has fewer components)
.package(url: "https://github.com/muhittincamdali/SwiftUI-Design-System-Pro", from: "1.0.0"),
```

### Tuist dependency name

```swift
// In Project.swift targets
.external(name: "SwiftUIDesignSystemPro"),
```

After adding to Tuist/Package.swift:
```bash
tuist install    # Resolves and fetches the package
tuist generate   # Creates the Xcode project with the dependency
tuist build      # Verify it compiles
```

### Modular imports

```swift
import DesignSystemPro          // Full system
import DesignSystemProCore       // Tokens only
import DesignSystemProComponents // Components only
import DesignSystemProTheme      // Theme engine only
```

## App Setup

```swift
import DesignSystemPro

@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            DSApp {
                ContentView()
            }
        }
    }
}
```

`DSApp` injects the theme environment into the view hierarchy. All DS components read from this environment.

## Components

### Buttons

**DSButton** — 6 variants, 5 sizes, loading states:
```swift
DSButton("Subscribe", style: .primary) { await subscribe() }
DSButton("Cancel", style: .secondary) { cancel() }
DSButton("Delete", style: .destructive) { delete() }

// With loading state
DSButton("Processing...", style: .primary, isLoading: true) { }

// Static factory
DSButton.primary("Label") { action() }
```

**DSIconButton** — icon-only button:
```swift
DSIconButton(systemImage: "plus") { addItem() }
```

**DSButtonGroup** — horizontal button row:
```swift
DSButtonGroup {
    DSButton("Cancel", style: .secondary) { }
    DSButton("Confirm", style: .primary) { }
}
```

### Inputs

**DSTextField** — validated text input:
```swift
DSTextField("Email", text: $email, validation: .email)
DSTextField("Name", text: $name, leadingIcon: "person")
```

**DSTextArea** — multiline text:
```swift
DSTextArea("Description", text: $description, maxLines: 5)
```

**DSSearchField** — search with clear button:
```swift
DSSearchField("Search...", text: $query)
```

**DSOTPField** — one-time password input:
```swift
DSOTPField(code: $otpCode, length: 6)
```

### Display

**DSCard** — container with elevation:
```swift
DSCard { Text("Content") }                          // Basic
DSCard(style: .interactive) { Text("Tappable") }    // Tappable
DSCard(style: .media, image: "hero") { Text("...") } // With image
```

**DSBadge** — status indicators:
```swift
DSBadge("New")
DSStatusBadge(.success, "Active")
DSCounterBadge(count: 5)
```

**DSAvatar** — user avatars:
```swift
DSAvatar(initials: "JD", size: .medium)
DSAvatar(image: "profile", size: .large, isOnline: true)
DSAvatarGroup(users: users, maxVisible: 3)
```

**DSSkeleton** — loading placeholders:
```swift
DSSkeletonText(lines: 3)
DSSkeletonCard()
ContentView().dsLoadingSkeleton(isLoading: isLoading)
```

### Feedback

**DSToast** — notification queue:
```swift
DSToastManager.shared.show(.success("Saved"))
DSToastManager.shared.show(.error("Failed", action: ("Retry", { retry() })))
DSToastManager.shared.show(.warning("Low storage"))
DSToastManager.shared.show(.info("Tip: swipe to dismiss"))
```

**DSAlert** — inline alerts:
```swift
DSAlert(.warning, "Your trial expires in 3 days")
```

### Selection

```swift
DSToggle("Dark mode", isOn: $isDark)
DSCheckbox("Accept terms", isChecked: $accepted)
DSRadio("Option A", isSelected: selected == .a) { selected = .a }
```

### Navigation

```swift
DSNavigationBar(title: "Settings")
DSTabBar(selection: $tab) {
    DSTabItem("Home", icon: "house")
    DSTabItem("Search", icon: "magnifyingglass")
}
```

### Data

```swift
DSProgressBar(value: 0.7, style: .linear)
DSStatCard(title: "Revenue", value: "$12,400", trend: .up(12))
```

## Token System

### ColorTokens

```swift
// Semantic colors (auto light/dark)
ColorTokens.Background.primary
ColorTokens.Background.secondary
ColorTokens.Foreground.primary
ColorTokens.Accent.primary
ColorTokens.Status.success    // Also: .error, .warning, .info
ColorTokens.Border.focus

// Resolve for specific context
let color = ColorTokens.Accent.primary.resolved(for: colorScheme, highContrast: isHighContrast)
```

### TypographyTokens

| Token | Size | Weight |
|-------|------|--------|
| Display.hero | 72pt | Bold |
| Display.title | 60pt | Bold |
| Display.large | 48pt | Semibold |
| Heading.h1 | 24pt | Bold |
| Heading.h2 | 20pt | Semibold |
| Heading.h3 | 18pt | Semibold |
| Body.large | 18pt | Regular |
| Body.medium | 16pt | Regular (base) |
| Body.small | 14pt | Regular |
| UI.button | 14pt | Semibold |
| UI.caption | 12pt | Regular |
| UI.badge | 9pt | Semibold |

```swift
Text("Hello").dsTypography(.heading(.h1))
Text("Body").dsBodyStyle(.medium)
```

### SpacingTokens (8pt grid)

| Token | Value |
|-------|-------|
| none | 0pt |
| xxxs | 2pt |
| xxs | 4pt |
| xs | 6pt |
| sm | 8pt (base) |
| md | 12pt |
| lg | 16pt (most common) |
| xl | 20pt |
| xxl | 24pt |
| xxxl | 32pt |
| massive | 48pt |

```swift
VStack(spacing: SpacingTokens.lg) { }
View().dsPadding(.lg)
View().dsScreenEdgePadding()  // Responsive edge insets
```

### ShadowTokens

```swift
View().dsShadow(ShadowTokens.card)
View().dsElevation(.level2)  // .level1 through .level6
```

### BorderTokens

```swift
View().dsCornerRadius(.lg)
View().dsStrokeBorder(color: ColorTokens.Border.focus)
```

## Theming

### Built-in themes

```swift
ThemeManager.shared.setTheme(LightTheme())
ThemeManager.shared.setTheme(DarkTheme())
ThemeManager.shared.setTheme(PresetThemes.ocean)   // Also: .forest, .sunset, .lavender
ThemeManager.shared.followSystem = true              // Auto light/dark
```

### White-label configuration

```swift
let config = WhiteLabelConfiguration(
    brand: BrandConfiguration(
        primaryColor: Color(hex: "#FF5722"),
        secondaryColor: Color(hex: "#3F51B5"),
        fontFamily: "CustomFont"  // Your Google Font
    ),
    appName: "MyApp"
)
ThemeManager.shared.setTheme(config.lightTheme)
```

### Custom theme

```swift
let brandTheme = CustomTheme(
    id: "myBrand",
    name: "My Brand",
    colorScheme: .light,
    colors: ThemeColors(accent: .purple, accentSecondary: .pink),
    borders: ThemeBorders(radiusMedium: 12)
)
ThemeManager.shared.setTheme(brandTheme)
```

## Build Your Own Fallback

If SwiftUI-Design-System-Pro is unavailable, build a minimal token layer:

```swift
// DesignTokens.swift — your own token system using the same patterns
enum Colors {
    static let accentPrimary = Color("AccentPrimary")    // From Asset Catalog
    static let backgroundPrimary = Color("BackgroundPrimary")
    static let foregroundPrimary = Color("ForegroundPrimary")
    static let statusSuccess = Color.green
    static let statusError = Color.red
}

enum Spacing {
    static let xs: CGFloat = 4
    static let sm: CGFloat = 8
    static let md: CGFloat = 12
    static let lg: CGFloat = 16
    static let xl: CGFloat = 24
    static let xxl: CGFloat = 32
}

enum Typography {
    static let h1 = Font.system(size: 24, weight: .bold)
    static let body = Font.system(size: 16, weight: .regular)
    static let caption = Font.system(size: 12, weight: .regular)
    // Replace .system with custom font when Google Fonts are installed
}
```

This gives you the same semantic token API without the third-party dependency. Add components (PrimaryButton, Card, etc.) as SwiftUI views that read from these tokens.
