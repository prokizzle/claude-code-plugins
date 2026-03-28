# Native SwiftUI Theme Engine

Replaces third-party SwiftUI-Design-System-Pro theme system. All code is production-ready Swift, iOS 17+.

## 1. ThemeManager (@Observable)

```swift
@Observable
final class ThemeManager {
    var currentTheme: Theme = .light
    var strategy: VisualStrategy = .cinematic
    var customColors: [String: Color] = [:]

    func setTheme(_ theme: Theme) {
        withAnimation(AnimationTokens.standard) {
            currentTheme = theme
        }
        UserDefaults.standard.set(theme.rawValue, forKey: "selectedTheme")
    }

    func setStrategy(_ strategy: VisualStrategy) {
        self.strategy = strategy
        UserDefaults.standard.set(strategy.rawValue, forKey: "visualStrategy")
    }

    func updateCustomColor(_ color: Color, forKey key: String) {
        customColors[key] = color
        persistCustomColors()
    }

    func applyWhiteLabel(_ config: WhiteLabelConfig) {
        for (key, color) in config.customColors {
            customColors[key] = color
        }
        persistCustomColors()
    }

    var colorTokens: ColorTokens {
        currentTheme.colorTokens(customOverrides: customColors)
    }

    var strategyTokens: StrategyTokens {
        StrategyTokens(strategy: strategy)
    }

    func restoreFromDefaults() {
        if let raw = UserDefaults.standard.string(forKey: "selectedTheme"),
           let theme = Theme(rawValue: raw) {
            currentTheme = theme
        }
        if let raw = UserDefaults.standard.string(forKey: "visualStrategy"),
           let strategy = VisualStrategy(rawValue: raw) {
            self.strategy = strategy
        }
        restoreCustomColors()
    }

    private func persistCustomColors() {
        let hexMap = customColors.mapValues { $0.hexString }
        UserDefaults.standard.set(hexMap, forKey: "customColors")
    }

    private func restoreCustomColors() {
        guard let hexMap = UserDefaults.standard.dictionary(forKey: "customColors") as? [String: String] else { return }
        customColors = hexMap.compactMapValues { Color(hex: $0) }
    }
}
```

## 2. Theme Enum

```swift
enum Theme: String, CaseIterable, Identifiable {
    case light, dark, highContrast
    case ocean, forest, sunset, lavender

    var id: String { rawValue }

    func colorTokens(customOverrides: [String: Color] = [:]) -> ColorTokens {
        var tokens = baseTokens
        if let primary = customOverrides["primary"] { tokens.primary = primary }
        if let secondary = customOverrides["secondary"] { tokens.secondary = secondary }
        if let background = customOverrides["background"] { tokens.background = background }
        if let surface = customOverrides["surface"] { tokens.surface = surface }
        if let onPrimary = customOverrides["onPrimary"] { tokens.onPrimary = onPrimary }
        if let onBackground = customOverrides["onBackground"] { tokens.onBackground = onBackground }
        return tokens
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .light, .ocean, .forest, .sunset, .lavender: return .light
        case .dark: return .dark
        case .highContrast: return nil
        }
    }

    var displayName: String {
        switch self {
        case .light: return "Light"
        case .dark: return "Dark"
        case .highContrast: return "High Contrast"
        case .ocean: return "Ocean"
        case .forest: return "Forest"
        case .sunset: return "Sunset"
        case .lavender: return "Lavender"
        }
    }

    private var baseTokens: ColorTokens {
        switch self {
        case .light:
            return ColorTokens(
                primary: Color(hex: "007AFF"),
                secondary: Color(hex: "5856D6"),
                background: Color(hex: "FFFFFF"),
                surface: Color(hex: "F2F2F7"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "000000"),
                border: Color(hex: "C6C6C8"),
                error: Color(hex: "FF3B30"),
                success: Color(hex: "34C759")
            )
        case .dark:
            return ColorTokens(
                primary: Color(hex: "0A84FF"),
                secondary: Color(hex: "5E5CE6"),
                background: Color(hex: "000000"),
                surface: Color(hex: "1C1C1E"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "FFFFFF"),
                border: Color(hex: "38383A"),
                error: Color(hex: "FF453A"),
                success: Color(hex: "30D158")
            )
        case .highContrast:
            return ColorTokens(
                primary: Color(hex: "0040DD"),
                secondary: Color(hex: "3634A3"),
                background: Color(hex: "FFFFFF"),
                surface: Color(hex: "E5E5EA"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "000000"),
                border: Color(hex: "000000"),
                error: Color(hex: "D70015"),
                success: Color(hex: "248A3D")
            )
        case .ocean:
            return ColorTokens(
                primary: Color(hex: "0077B6"),
                secondary: Color(hex: "00B4D8"),
                background: Color(hex: "CAF0F8"),
                surface: Color(hex: "ADE8F4"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "03045E"),
                border: Color(hex: "90E0EF"),
                error: Color(hex: "D00000"),
                success: Color(hex: "2D6A4F")
            )
        case .forest:
            return ColorTokens(
                primary: Color(hex: "2D6A4F"),
                secondary: Color(hex: "40916C"),
                background: Color(hex: "F0F7F4"),
                surface: Color(hex: "D8F3DC"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "1B4332"),
                border: Color(hex: "95D5B2"),
                error: Color(hex: "AE2012"),
                success: Color(hex: "2D6A4F")
            )
        case .sunset:
            return ColorTokens(
                primary: Color(hex: "E85D04"),
                secondary: Color(hex: "F48C06"),
                background: Color(hex: "FFF3E0"),
                surface: Color(hex: "FFE0B2"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "370617"),
                border: Color(hex: "FFCC80"),
                error: Color(hex: "D00000"),
                success: Color(hex: "2E7D32")
            )
        case .lavender:
            return ColorTokens(
                primary: Color(hex: "7B2D8E"),
                secondary: Color(hex: "9C4DC9"),
                background: Color(hex: "F3E5F5"),
                surface: Color(hex: "E1BEE7"),
                onPrimary: Color(hex: "FFFFFF"),
                onBackground: Color(hex: "311B47"),
                border: Color(hex: "CE93D8"),
                error: Color(hex: "C62828"),
                success: Color(hex: "388E3C")
            )
        }
    }
}
```

## 3. ColorTokens and Environment Keys

```swift
struct ColorTokens {
    var primary: Color
    var secondary: Color
    var background: Color
    var surface: Color
    var onPrimary: Color
    var onBackground: Color
    var border: Color
    var error: Color
    var success: Color
}

private struct ColorsKey: EnvironmentKey {
    static let defaultValue = Theme.light.colorTokens()
}

extension EnvironmentValues {
    var colors: ColorTokens {
        get { self[ColorsKey.self] }
        set { self[ColorsKey.self] = newValue }
    }
}
```

Components read tokens from the environment:

```swift
struct ExampleCard: View {
    @Environment(\.colors) private var colors

    var body: some View {
        VStack {
            Text("Hello")
                .foregroundStyle(colors.onBackground)
        }
        .padding()
        .background(colors.surface)
        .overlay(RoundedRectangle(cornerRadius: 12).stroke(colors.border))
    }
}
```

## 4. ThemeProvider (App Root Wrapper)

```swift
struct ThemeProvider<Content: View>: View {
    @State private var themeManager = ThemeManager()
    let content: () -> Content

    var body: some View {
        content()
            .environment(\.colors, themeManager.colorTokens)
            .environment(\.strategyTokens, themeManager.strategyTokens)
            .environment(themeManager)
            .preferredColorScheme(themeManager.currentTheme.colorScheme)
            .onAppear { themeManager.restoreFromDefaults() }
    }
}
```

App setup:

```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            ThemeProvider {
                ContentView()
            }
        }
    }
}
```

## 5. White-Label Configuration

```swift
struct WhiteLabelConfig {
    let primaryColor: Color
    let secondaryColor: Color
    let fontFamily: String
    let appName: String

    var customColors: [String: Color] {
        ["primary": primaryColor, "secondary": secondaryColor]
    }
}
```

Apply a white-label config at launch or from settings:

```swift
// In your app initialization or settings handler:
@Environment(ThemeManager.self) private var themeManager

func applyBranding() {
    let config = WhiteLabelConfig(
        primaryColor: Color(hex: "FF6600"),
        secondaryColor: Color(hex: "003366"),
        fontFamily: "AvenirNext",
        appName: "ClientApp"
    )
    themeManager.applyWhiteLabel(config)
}
```

## 6. Theme Persistence

Theme preference and custom colors persist via UserDefaults. The selected theme is stored as its raw string value. Custom colors are stored as a `[String: String]` dictionary of hex values, then decoded back to `Color` on restore. Both `persistCustomColors()` and `restoreFromDefaults()` are shown in the ThemeManager above.

Hex conversion helpers:

```swift
extension Color {
    init?(hex: String) {
        let hex = hex.trimmingCharacters(in: .alphanumerics.inverted)
        guard hex.count == 6, let int = UInt64(hex, radix: 16) else { return nil }
        let r = Double((int >> 16) & 0xFF) / 255
        let g = Double((int >> 8) & 0xFF) / 255
        let b = Double(int & 0xFF) / 255
        self.init(red: r, green: g, blue: b)
    }

    var hexString: String {
        let components = UIColor(self).cgColor.components ?? [0, 0, 0]
        let r = Int((components[0] * 255).rounded())
        let g = Int((components[1] * 255).rounded())
        let b = Int((components[2] * 255).rounded())
        return String(format: "%02X%02X%02X", r, g, b)
    }
}
```

## 7. Theme Switcher UI Component

```swift
struct ThemeSwitcherView: View {
    @Environment(ThemeManager.self) private var themeManager

    var body: some View {
        List {
            ForEach(Theme.allCases) { theme in
                Button {
                    themeManager.setTheme(theme)
                } label: {
                    HStack {
                        ThemePreviewSwatch(theme: theme)
                        Text(theme.displayName)
                            .foregroundStyle(themeManager.colorTokens.onBackground)
                        Spacer()
                        if themeManager.currentTheme == theme {
                            Image(systemName: "checkmark")
                                .foregroundStyle(themeManager.colorTokens.primary)
                        }
                    }
                }
            }
        }
        .navigationTitle("Appearance")
    }
}

struct ThemePreviewSwatch: View {
    let theme: Theme

    var body: some View {
        let tokens = theme.colorTokens()
        HStack(spacing: 2) {
            Circle().fill(tokens.primary).frame(width: 16, height: 16)
            Circle().fill(tokens.secondary).frame(width: 16, height: 16)
            Circle().fill(tokens.background).frame(width: 16, height: 16)
                .overlay(Circle().stroke(tokens.border, lineWidth: 1))
        }
        .padding(4)
        .background(tokens.surface, in: RoundedRectangle(cornerRadius: 8))
    }
}
```
