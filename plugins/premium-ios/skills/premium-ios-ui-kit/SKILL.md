---
name: premium-ios-ui-kit
description: Use when building SwiftUI screens, adding UI components, creating forms/lists/cards, or making an app look premium. Triggers on 'add a card', 'build a settings screen', 'premium components', 'UI kit', 'design system components', 'empty state', 'toast notification', 'dashboard'
---

# SwiftUI UI Kit — Native-First

Scaffolds production-ready, theme-aware SwiftUI screens using **native controls wherever possible** and custom Premium components only where SwiftUI has no equivalent. This preserves free Liquid Glass on iOS 26+ and keeps the app aligned with platform conventions.

## Core Principle: Native First, Premium Where It Matters

### Use Native (free Liquid Glass, platform behavior, accessibility built-in)

| Need | Use Native | NOT Custom |
|---|---|---|
| Buttons | `Button` + `.buttonStyle()` + `.tint()` | ~~PremiumButton~~ |
| Toggles | `Toggle` + `.tint(colors.primary)` | ~~PremiumToggle~~ |
| Sliders | `Slider` + `.tint(colors.primary)` | ~~PremiumSlider~~ |
| Steppers | `Stepper` | ~~PremiumStepper~~ |
| Pickers | `Picker` with `.segmented` / `.menu` / `.wheel` | ~~PremiumSegmentedControl~~ |
| Search | `.searchable(text:)` modifier | ~~PremiumSearchBar~~ |
| Tab bar | `TabView` | ~~PremiumTabBar~~ |
| Navigation bar | `NavigationStack` + `.navigationTitle()` | ~~PremiumNavBar~~ |
| Toolbar | `.toolbar { }` | ~~custom toolbar~~ |
| Sheets | `.sheet()` + `.presentationDetents()` | ~~PremiumBottomSheet~~ |
| Action sheets | `.confirmationDialog()` | ~~PremiumActionSheet~~ |
| Alerts | `.alert()` | ~~custom alert~~ |
| Progress | `ProgressView` + `.tint(colors.primary)` | ~~custom spinner~~ |
| Text fields | `TextField` / `SecureField` | (use `PremiumTextField` only when validation states needed) |
| Lists | `List` + `.listStyle(.insetGrouped)` | ~~custom list~~ |

**Why:** These controls get automatic Liquid Glass on iOS 26, automatic accessibility, and platform-correct behavior. Wrapping them in custom views loses all of that.

### Premium Components (no native equivalent — worth customizing)

| Component | Why Custom | Reference |
|---|---|---|
| `PremiumCard` | SwiftUI has no card view; containers need themed elevation/borders | `native-components.md` §2 |
| `PremiumTextField` | Validation states (idle/valid/error), leading/trailing icons | `native-components.md` §3 |
| `PremiumBadge` | Status dots, counters, labels — no native equivalent | `native-components.md` §4 |
| `PremiumAvatar` | Initials fallback, online indicator — no native equivalent | `native-components.md` §5 |
| `PremiumSkeleton` | Shimmer loading placeholders — no native equivalent | `native-components.md` §6 |
| `ToastManager` + `PremiumToast` | Transient notifications — no native equivalent | `native-components.md` §7 |
| `PremiumProgressBar` | Themed color-coded progress — beyond native ProgressView | `native-components.md` §9 |
| `PremiumStatCard` | Dashboard metric display — no native equivalent | `native-components.md` §10 |
| `PremiumEmptyState` | Icon + title + message + CTA — no native equivalent | `native-ui-kit.md` §Content |
| `PremiumChip` | Dismissible filter tags — no native equivalent | `native-ui-kit.md` §Content |
| `PremiumBanner` | Persistent info/warning/error messages — no native equivalent | `native-ui-kit.md` §Feedback |
| `PremiumLoadingOverlay` | Fullscreen blocking overlay — no native equivalent | `native-ui-kit.md` §Feedback |
| `PremiumListRow` | Styled row with icon badge + subtitle + chevron | `native-ui-kit.md` §Content |
| `PremiumSectionHeader` | Title + action button + badge count | `native-ui-kit.md` §Content |
| `SettingsRow` | Icon-badged settings label (used inside native `List`) | `native-ui-kit.md` §Navigation |

## Prerequisites

Before scaffolding, ensure the token + theme foundation exists:
1. **Design tokens** — `ColorTokens`, `Spacing`, `TypographyTokens`, `ShadowTokens`, `CornerRadius`, `AnimationTokens` → `references/native-design-tokens.md`
2. **Theme engine** — `ThemeManager`, `ThemeProvider`, `@Environment(\.colors)` → `references/native-theme-engine.md`
3. **Animations** — micro-interaction modifiers → `references/native-animations.md`

## How to Use

1. **Check the native-first table above.** If the need maps to a native control, use it with `.tint(colors.primary)` and token-based spacing. Done.
2. **If no native equivalent exists,** find the Premium component in the catalog and read its reference file for full implementation.
3. **Adapt to the app** — wire to data model, rename if needed.
4. **Apply accessibility** — VoiceOver labels, Dynamic Type, color contrast.

## ButtonStyle Over Custom Button Views

Instead of a custom `PremiumButton` view, define `ButtonStyle` conformances. This keeps native `Button` (preserving Liquid Glass) while adding consistent styling:

```swift
struct PrimaryButtonStyle: ButtonStyle {
    @Environment(\.colors) private var colors
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .typography(TypographyTokens.buttonLabel)
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(colors.primary)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
            .opacity(isEnabled ? (configuration.isPressed ? 0.85 : 1) : 0.5)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(AnimationTokens.fast, value: configuration.isPressed)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    @Environment(\.colors) private var colors

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .typography(TypographyTokens.buttonLabel)
            .foregroundStyle(colors.primary)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(colors.surface)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
            .overlay(RoundedRectangle(cornerRadius: CornerRadius.md).stroke(colors.border))
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(AnimationTokens.fast, value: configuration.isPressed)
    }
}

struct DestructiveButtonStyle: ButtonStyle {
    @Environment(\.colors) private var colors

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .typography(TypographyTokens.buttonLabel)
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(colors.error)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
            .opacity(configuration.isPressed ? 0.85 : 1)
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(AnimationTokens.fast, value: configuration.isPressed)
    }
}

// Usage — still a native Button, gets Liquid Glass in toolbars
Button("Continue") { /* action */ }
    .buttonStyle(PrimaryButtonStyle())
```

## Scaffolding Rules

### 1. Prefer native controls with `.tint()` over custom views
```swift
// Native toggle — gets Liquid Glass, accessibility, platform behavior
Toggle("Notifications", isOn: $enabled)
    .tint(colors.primary)

// Native picker — adapts to context automatically
Picker("Sort", selection: $sort) {
    ForEach(SortOption.allCases, id: \.self) { Text($0.label) }
}
.pickerStyle(.segmented)
```

### 2. Premium components MUST read colors from environment
```swift
@Environment(\.colors) private var colors
```

### 3. Typography MUST support Dynamic Type
```swift
// System fonts — use TypographyModifier
Text("Title").typography(.headingH2)

// Custom fonts — ALWAYS use relativeTo for scaling
.font(.custom("Poppins-Bold", size: 28, relativeTo: .title))
```

### 4. Layout MUST use spacing tokens
```swift
.padding(Spacing.lg)               // not .padding(16)
.padding(.horizontal, Spacing.md)  // not .padding(.horizontal, 12)
```

### 5. Shapes MUST use corner radius tokens
```swift
.clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
```

### 6. Animations MUST use token timing + respect Reduce Motion
```swift
.animation(AnimationTokens.springSmooth, value: isExpanded)

// Or with Reduce Motion support:
.motionSafe(AnimationTokens.springSmooth)
```

### 7. Interactive elements MUST include haptic feedback
```swift
Button { HapticManager.impact(.light); doAction() } label: { /* ... */ }
```

## Screen Patterns

Use native containers + Premium content components:

| Pattern | Native Container | Premium Components Inside |
|---|---|---|
| Settings | `NavigationStack` + `List(.insetGrouped)` + native `Toggle`/`NavigationLink` | `SettingsRow` for icon badges |
| Dashboard | `NavigationStack` + `ScrollView` + `LazyVGrid` | `PremiumStatCard`, `PremiumCard`, `PremiumSectionHeader` |
| List | `NavigationStack` + `List` + `.searchable()` | `PremiumEmptyState`, `PremiumListRow` |
| Detail | `NavigationStack` + `ScrollView` | `PremiumCard`, `PremiumBadge` |
| Form | `NavigationStack` + `Form` | `PremiumTextField` (validation), native `Picker`/`Toggle` |

See `references/native-ui-kit.md` for full pattern implementations.

## Anti-Patterns (Never Do)

- Wrapping `Button`, `Toggle`, `Slider`, `Picker` in custom views — loses Liquid Glass
- Using `.sheet` alternatives when `.sheet` + `.presentationDetents` works — loses glass
- Using custom search bar when `.searchable` works — loses glass + platform search behavior
- Using custom tab bar when `TabView` works — loses glass + iPad sidebar adaptation
- Raw color values in views: `Color.blue` — use `colors.primary`
- Raw spacing: `.padding(16)` — use `Spacing.lg`
- Fixed font sizes: `.font(.system(size: 16))` — use `.typography(.bodyMedium)`
- Missing accessibility labels on interactive elements
