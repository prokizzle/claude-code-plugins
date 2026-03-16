# Native SwiftUI Design Tokens

Replaces the third-party SwiftUI-Design-System-Pro token system with a native SwiftUI implementation. All code is production-ready Swift, iOS 17+.

## 1. Color Tokens

```swift
struct ColorTokens {
    // Semantic colors
    let primary: Color
    let secondary: Color
    let accent: Color

    // Background
    let background: Color
    let backgroundSecondary: Color
    let surface: Color
    let surfaceVariant: Color

    // Foreground
    let foreground: Color
    let foregroundSecondary: Color

    // Status
    let success: Color
    let warning: Color
    let error: Color
    let info: Color

    // Border
    let border: Color
    let borderFocus: Color
    let divider: Color
}

extension ColorTokens {
    static let light = ColorTokens(
        primary: Color(hex: "006FFD"),
        secondary: Color(hex: "5856D6"),
        accent: Color(hex: "FF9500"),
        background: Color(hex: "FFFFFF"),
        backgroundSecondary: Color(hex: "F2F2F7"),
        surface: Color(hex: "FFFFFF"),
        surfaceVariant: Color(hex: "F2F2F7"),
        foreground: Color(hex: "1C1C1E"),
        foregroundSecondary: Color(hex: "8E8E93"),
        success: Color(hex: "34C759"),
        warning: Color(hex: "FF9F0A"),
        error: Color(hex: "FF3B30"),
        info: Color(hex: "007AFF"),
        border: Color(hex: "D1D1D6"),
        borderFocus: Color(hex: "006FFD"),
        divider: Color(hex: "E5E5EA")
    )

    static let dark = ColorTokens(
        primary: Color(hex: "0A84FF"),
        secondary: Color(hex: "5E5CE6"),
        accent: Color(hex: "FF9F0A"),
        background: Color(hex: "000000"),
        backgroundSecondary: Color(hex: "1C1C1E"),
        surface: Color(hex: "1C1C1E"),
        surfaceVariant: Color(hex: "2C2C2E"),
        foreground: Color(hex: "FFFFFF"),
        foregroundSecondary: Color(hex: "8E8E93"),
        success: Color(hex: "30D158"),
        warning: Color(hex: "FFD60A"),
        error: Color(hex: "FF453A"),
        info: Color(hex: "0A84FF"),
        border: Color(hex: "38383A"),
        borderFocus: Color(hex: "0A84FF"),
        divider: Color(hex: "38383A")
    )
}
```

### Themed Presets

```swift
extension ColorTokens {
    static let ocean = ColorTokens(
        primary: Color(hex: "0077B6"), secondary: Color(hex: "00B4D8"),
        accent: Color(hex: "90E0EF"), background: Color(hex: "F0F8FF"),
        backgroundSecondary: Color(hex: "CAF0F8"), surface: Color(hex: "FFFFFF"),
        surfaceVariant: Color(hex: "E0F7FA"), foreground: Color(hex: "03045E"),
        foregroundSecondary: Color(hex: "0096C7"), success: Color(hex: "06D6A0"),
        warning: Color(hex: "F4A261"), error: Color(hex: "E63946"),
        info: Color(hex: "0077B6"), border: Color(hex: "90E0EF"),
        borderFocus: Color(hex: "0077B6"), divider: Color(hex: "CAF0F8")
    )

    static let forest = ColorTokens(
        primary: Color(hex: "2D6A4F"), secondary: Color(hex: "40916C"),
        accent: Color(hex: "95D5B2"), background: Color(hex: "F0FFF4"),
        backgroundSecondary: Color(hex: "D8F3DC"), surface: Color(hex: "FFFFFF"),
        surfaceVariant: Color(hex: "E8F5E9"), foreground: Color(hex: "1B4332"),
        foregroundSecondary: Color(hex: "52B788"), success: Color(hex: "40916C"),
        warning: Color(hex: "E9C46A"), error: Color(hex: "D62828"),
        info: Color(hex: "2D6A4F"), border: Color(hex: "95D5B2"),
        borderFocus: Color(hex: "2D6A4F"), divider: Color(hex: "D8F3DC")
    )

    static let sunset = ColorTokens(
        primary: Color(hex: "E76F51"), secondary: Color(hex: "F4A261"),
        accent: Color(hex: "E9C46A"), background: Color(hex: "FFFBF5"),
        backgroundSecondary: Color(hex: "FFF1E6"), surface: Color(hex: "FFFFFF"),
        surfaceVariant: Color(hex: "FFF3E0"), foreground: Color(hex: "264653"),
        foregroundSecondary: Color(hex: "E76F51"), success: Color(hex: "2A9D8F"),
        warning: Color(hex: "F4A261"), error: Color(hex: "E63946"),
        info: Color(hex: "264653"), border: Color(hex: "F4A261"),
        borderFocus: Color(hex: "E76F51"), divider: Color(hex: "FFF1E6")
    )

    static let lavender = ColorTokens(
        primary: Color(hex: "7B2CBF"), secondary: Color(hex: "9D4EDD"),
        accent: Color(hex: "C77DFF"), background: Color(hex: "FAF5FF"),
        backgroundSecondary: Color(hex: "F3E8FF"), surface: Color(hex: "FFFFFF"),
        surfaceVariant: Color(hex: "EDE7F6"), foreground: Color(hex: "240046"),
        foregroundSecondary: Color(hex: "9D4EDD"), success: Color(hex: "06D6A0"),
        warning: Color(hex: "FFB703"), error: Color(hex: "E63946"),
        info: Color(hex: "7B2CBF"), border: Color(hex: "C77DFF"),
        borderFocus: Color(hex: "7B2CBF"), divider: Color(hex: "F3E8FF")
    )
}
```

### Hex Color Extension

```swift
extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: .alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let r, g, b: Double
        (r, g, b) = (Double((int >> 16) & 0xFF) / 255, Double((int >> 8) & 0xFF) / 255, Double(int & 0xFF) / 255)
        self.init(.sRGB, red: r, green: g, blue: b, opacity: 1)
    }
}
```

## 2. Spacing Grid (8pt Base)

```swift
enum Spacing {
    static let xxs: CGFloat = 2
    static let xs: CGFloat = 4
    static let sm: CGFloat = 8   // base
    static let md: CGFloat = 12
    static let lg: CGFloat = 16  // most common
    static let xl: CGFloat = 24
    static let xxl: CGFloat = 32
    static let xxxl: CGFloat = 48

    static func grid(_ multiplier: CGFloat) -> CGFloat { 8 * multiplier }
}
```

## 3. Typography Scale

```swift
struct FontStyle {
    let size: CGFloat
    let weight: Font.Weight
    let lineHeight: CGFloat
    let letterSpacing: CGFloat
}

enum TypographyTokens {
    static let displayLarge = FontStyle(size: 57, weight: .bold, lineHeight: 64, letterSpacing: -0.25)
    static let displayMedium = FontStyle(size: 45, weight: .bold, lineHeight: 52, letterSpacing: 0)
    static let headingH1 = FontStyle(size: 32, weight: .bold, lineHeight: 40, letterSpacing: 0)
    static let headingH2 = FontStyle(size: 28, weight: .semibold, lineHeight: 36, letterSpacing: 0)
    static let headingH3 = FontStyle(size: 24, weight: .semibold, lineHeight: 32, letterSpacing: 0)
    static let bodyLarge = FontStyle(size: 18, weight: .regular, lineHeight: 28, letterSpacing: 0)
    static let bodyMedium = FontStyle(size: 16, weight: .regular, lineHeight: 24, letterSpacing: 0)
    static let bodySmall = FontStyle(size: 14, weight: .regular, lineHeight: 20, letterSpacing: 0)
    static let caption = FontStyle(size: 12, weight: .regular, lineHeight: 16, letterSpacing: 0.4)
    static let buttonLabel = FontStyle(size: 14, weight: .semibold, lineHeight: 20, letterSpacing: 0.1)
}
```

### Typography ViewModifier

```swift
struct TypographyModifier: ViewModifier {
    let style: FontStyle
    var customFont: String? = nil

    func body(content: Content) -> some View {
        let font: Font = if let customFont {
            .custom(customFont, size: style.size).weight(style.weight)
        } else {
            .system(size: style.size, weight: style.weight)
        }

        content
            .font(font)
            .lineSpacing(style.lineHeight - style.size)
            .tracking(style.letterSpacing)
    }
}

extension View {
    func typography(_ style: FontStyle) -> some View {
        modifier(TypographyModifier(style: style))
    }

    func typography(_ style: FontStyle, customFont: String) -> some View {
        modifier(TypographyModifier(style: style, customFont: customFont))
    }
}
```

### Usage with Custom Google Fonts

Register fonts in your Info.plist under `UIAppFonts`, then apply:

```swift
Text("Heading")
    .typography(.headingH1, customFont: "Poppins-Bold")

Text("Body text")
    .typography(.bodyMedium, customFont: "Inter-Regular")
```

## 4. Shadow Tokens (5 Elevation Levels)

```swift
struct ShadowToken {
    let color: Color
    let radius: CGFloat
    let x: CGFloat
    let y: CGFloat
}

enum ShadowTokens {
    static let level1 = ShadowToken(color: .black.opacity(0.08), radius: 4, x: 0, y: 2)
    static let level2 = ShadowToken(color: .black.opacity(0.12), radius: 8, x: 0, y: 4)
    static let level3 = ShadowToken(color: .black.opacity(0.16), radius: 12, x: 0, y: 8)
    static let level4 = ShadowToken(color: .black.opacity(0.20), radius: 16, x: 0, y: 12)
    static let level5 = ShadowToken(color: .black.opacity(0.24), radius: 24, x: 0, y: 16)
}

struct ElevationModifier: ViewModifier {
    let shadow: ShadowToken

    func body(content: Content) -> some View {
        content.shadow(color: shadow.color, radius: shadow.radius, x: shadow.x, y: shadow.y)
    }
}

extension View {
    func elevation(_ shadow: ShadowToken) -> some View {
        modifier(ElevationModifier(shadow: shadow))
    }
}
```

## 5. Border and Corner Radius Tokens

```swift
enum CornerRadius {
    static let none: CGFloat = 0
    static let sm: CGFloat = 4
    static let md: CGFloat = 8
    static let lg: CGFloat = 12
    static let xl: CGFloat = 16
    static let xxl: CGFloat = 24
    static let full: CGFloat = 999
}
```

## 6. Animation Timing Tokens

```swift
enum AnimationTokens {
    static let instant = Animation.easeOut(duration: 0.1)
    static let fast = Animation.easeOut(duration: 0.2)
    static let standard = Animation.easeInOut(duration: 0.3)
    static let slow = Animation.easeInOut(duration: 0.5)

    static let springSmooth = Animation.spring(response: 0.4, dampingFraction: 0.8)
    static let springLively = Animation.spring(response: 0.5, dampingFraction: 0.6)
    static let springBouncy = Animation.spring(response: 0.6, dampingFraction: 0.4)
}
```
