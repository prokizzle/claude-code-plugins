# Native SwiftUI UI Kit Reference

Components that have **no native SwiftUI equivalent** and benefit from customization. For buttons, toggles, sliders, pickers, search, tabs, sheets, and alerts — use native controls with `.tint(colors.primary)` to preserve Liquid Glass and platform behavior.

All components read from `@Environment(\.colors)` and use tokens from `native-design-tokens.md`. Base components (PremiumCard, PremiumTextField, PremiumBadge, PremiumAvatar, PremiumSkeleton, ToastManager, PremiumProgressBar) and strategy-aware components (HeroHeader, FloatingCard, StrategyEmptyState, StrategyDashboardCard, BrandedSettingsCard) are in `native-components.md`.

---

## ButtonStyles (use with native Button)

> These ButtonStyles are strategy-agnostic. Apply to native `Button` in any strategy.

Apply consistent styling without losing native Button behavior or Liquid Glass:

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

struct GhostButtonStyle: ButtonStyle {
    @Environment(\.colors) private var colors

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .typography(TypographyTokens.buttonLabel)
            .foregroundStyle(colors.foreground)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(configuration.isPressed ? colors.surfaceVariant : .clear)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
            .animation(AnimationTokens.fast, value: configuration.isPressed)
    }
}
```

Usage — still native `Button`, keeps Liquid Glass in toolbars:
```swift
Button("Continue") { doAction() }
    .buttonStyle(PrimaryButtonStyle())

Button("Cancel") { dismiss() }
    .buttonStyle(GhostButtonStyle())
```

---

## Content Components

### PremiumListRow
Styled row with icon badge, subtitle, trailing text, and chevron. Use as a primitive inside custom collections.
```swift
struct PremiumListRow: View {
    let title: String
    var subtitle: String? = nil
    var leadingIcon: String? = nil
    var leadingIconColor: Color? = nil
    var trailingText: String? = nil
    var showChevron: Bool = true
    var onTap: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        let content = HStack(spacing: Spacing.md) {
            if let leadingIcon {
                Image(systemName: leadingIcon)
                    .font(.body)
                    .foregroundStyle(leadingIconColor ?? colors.primary)
                    .frame(width: 28, height: 28)
                    .background((leadingIconColor ?? colors.primary).opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
            }
            VStack(alignment: .leading, spacing: Spacing.xxs) {
                Text(title)
                    .typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foreground)
                if let subtitle {
                    Text(subtitle)
                        .typography(TypographyTokens.caption)
                        .foregroundStyle(colors.foregroundSecondary)
                }
            }
            Spacer()
            if let trailingText {
                Text(trailingText)
                    .typography(TypographyTokens.bodySmall)
                    .foregroundStyle(colors.foregroundSecondary)
            }
            if showChevron {
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(colors.foregroundSecondary.opacity(0.5))
            }
        }
        .padding(.vertical, Spacing.md)
        .padding(.horizontal, Spacing.lg)
        .contentShape(Rectangle())

        if let onTap {
            Button(action: { HapticManager.selection(); onTap() }) { content }
                .buttonStyle(.plain)
        } else {
            content
        }
    }
}
```

### PremiumChip
Dismissible filter tag. No native equivalent. Strategy-agnostic.
```swift
struct PremiumChip: View {
    let label: String
    var icon: String? = nil
    var isSelected: Bool = false
    var onTap: (() -> Void)? = nil
    var onDismiss: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        HStack(spacing: Spacing.xs) {
            if let icon { Image(systemName: icon).font(.caption) }
            Text(label).typography(TypographyTokens.caption)
            if let onDismiss {
                Button {
                    HapticManager.impact(.light)
                    onDismiss()
                } label: {
                    Image(systemName: "xmark").font(.caption2.weight(.bold))
                }
                .accessibilityLabel("Remove \(label)")
            }
        }
        .foregroundStyle(isSelected ? colors.primary : colors.foregroundSecondary)
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.sm)
        .background(isSelected ? colors.primary.opacity(0.12) : colors.surfaceVariant)
        .clipShape(Capsule())
        .overlay(Capsule().stroke(isSelected ? colors.primary.opacity(0.3) : colors.border.opacity(0.3)))
        .onTapGesture { if let onTap { HapticManager.selection(); onTap() } }
        .animation(AnimationTokens.fast, value: isSelected)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
```

---

## Feedback Components

### PremiumLoadingOverlay
Fullscreen blocking overlay for operations that prevent interaction.
```swift
struct PremiumLoadingOverlay: View {
    let message: String
    @Environment(\.colors) private var colors

    var body: some View {
        ZStack {
            colors.background.opacity(0.7).ignoresSafeArea()
            VStack(spacing: Spacing.lg) {
                ProgressView()
                    .controlSize(.large)
                    .tint(colors.primary)
                Text(message)
                    .typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foreground)
            }
            .padding(Spacing.xxl)
            .background(colors.surface)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
            .elevation(ShadowTokens.level3)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(message)
        .accessibilityAddTraits(.updatesFrequently)
    }
}
```

### PremiumBanner
Persistent in-context message bar (info, warning, error, success). Different from Toast (which auto-dismisses).
```swift
struct PremiumBanner: View {
    enum Style { case info, warning, error, success }

    let style: Style
    let message: String
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil
    var onDismiss: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: iconName).foregroundStyle(bannerColor)
            Text(message).typography(TypographyTokens.bodySmall).foregroundStyle(colors.foreground)
            Spacer()
            if let actionTitle, let action {
                Button(actionTitle) { action() }
                    .typography(TypographyTokens.buttonLabel)
                    .foregroundStyle(bannerColor)
            }
            if let onDismiss {
                Button { onDismiss() } label: {
                    Image(systemName: "xmark").font(.caption.weight(.semibold))
                        .foregroundStyle(colors.foregroundSecondary)
                }
                .accessibilityLabel("Dismiss")
            }
        }
        .padding(Spacing.md)
        .background(bannerColor.opacity(0.08))
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
        .overlay(RoundedRectangle(cornerRadius: CornerRadius.md).stroke(bannerColor.opacity(0.2)))
    }

    private var iconName: String {
        switch style {
        case .info: "info.circle.fill"
        case .warning: "exclamationmark.triangle.fill"
        case .error: "xmark.octagon.fill"
        case .success: "checkmark.circle.fill"
        }
    }

    private var bannerColor: Color {
        switch style {
        case .info: colors.info
        case .warning: colors.warning
        case .error: colors.error
        case .success: colors.success
        }
    }
}
```

---

## Screen Patterns

Every screen uses `ChromelessNavContainer` (from `visual-strategies.md`) and reads
`@Environment(\.strategyTokens)` to select the right layout. Thinking-graph decides
per-screen whether native controls (List, TabView, .searchable) are acceptable.
The patterns below show the strategy-aware approach. For screens where thinking-graph
selects native controls, use standard SwiftUI with `.tint(colors.primary)`.

### Settings Screen
Uses `ChromelessNavContainer` + `BrandedSettingsCard`. Profile hero at top with `HeroHeader`. Preference groups as `BrandedSettingsCard`, NOT List sections. No `.listStyle(.insetGrouped)`.

```swift
struct SettingsScreen: View {
    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens
    @State private var notificationsEnabled = true

    var body: some View {
        ChromelessNavContainer(title: "Settings") {
            VStack(spacing: Spacing.lg) {
                HeroHeader(title: "Jane Doe", subtitle: "Premium Member", height: 180)

                BrandedSettingsCard(title: "Preferences") {
                    settingsToggle("Notifications", icon: "bell.fill",
                                   iconColor: colors.info, isOn: $notificationsEnabled)
                    Divider().padding(.leading, Spacing.xl + Spacing.lg)
                    settingsNavRow("Appearance", icon: "paintbrush.fill",
                                   iconColor: colors.primary)
                }
                .padding(.horizontal, Spacing.lg)

                BrandedSettingsCard(title: "About") {
                    settingsNavRow("Privacy", icon: "lock.fill", iconColor: .green)
                    Divider().padding(.leading, Spacing.xl + Spacing.lg)
                    settingsNavRow("Help & Support", icon: "questionmark.circle.fill",
                                   iconColor: .orange)
                }
                .padding(.horizontal, Spacing.lg)
            }
            .padding(.bottom, Spacing.xxl)
        }
    }

    private func settingsToggle(_ title: String, icon: String,
                                 iconColor: Color, isOn: Binding<Bool>) -> some View {
        Toggle(isOn: isOn) {
            HStack(spacing: Spacing.md) {
                Image(systemName: icon).font(.body).foregroundStyle(.white)
                    .frame(width: 28, height: 28)
                    .background(iconColor)
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
                Text(title).typography(TypographyTokens.bodyMedium)
            }
        }
        .tint(colors.primary)
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }

    private func settingsNavRow(_ title: String, icon: String,
                                 iconColor: Color) -> some View {
        Button {
            // Navigate
        } label: {
            HStack(spacing: Spacing.md) {
                Image(systemName: icon).font(.body).foregroundStyle(.white)
                    .frame(width: 28, height: 28)
                    .background(iconColor)
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
                Text(title).typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foreground)
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(colors.foregroundSecondary.opacity(0.5))
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.vertical, Spacing.md)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
```

### Dashboard Screen
Uses `ChromelessNavContainer` + `StrategyDashboardCard`. Switches on `tokens.collectionStyle`:
- `.magazine` (editorial): horizontal ScrollView with full-bleed cards
- `.floatingDepth` (spatial): VStack of translucent cards
- `.staggeredReveal` (cinematic): VStack with `.staggered(index:)` animation

```swift
struct DashboardScreen: View {
    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        ChromelessNavContainer(title: "Dashboard") {
            switch tokens.collectionStyle {
            case .magazine:
                ScrollView(.horizontal, showsIndicators: false) {
                    LazyHStack(spacing: Spacing.md) {
                        StrategyDashboardCard(title: "Sessions", value: "1,284",
                            trend: 12.5, backgroundImage: Image("metric-bg-1"))
                        StrategyDashboardCard(title: "Revenue", value: "$4,291",
                            trend: -3.2, backgroundImage: Image("metric-bg-2"))
                    }
                    .padding(.horizontal, Spacing.lg)
                }
                .frame(height: 200)
            case .floatingDepth:
                VStack(spacing: Spacing.md) {
                    StrategyDashboardCard(title: "Sessions", value: "1,284", trend: 12.5)
                    StrategyDashboardCard(title: "Revenue", value: "$4,291", trend: -3.2)
                }
                .padding(.horizontal, Spacing.lg)
            case .staggeredReveal:
                VStack(spacing: Spacing.md) {
                    StrategyDashboardCard(title: "Sessions", value: "1,284", trend: 12.5)
                        .staggered(index: 0)
                    StrategyDashboardCard(title: "Revenue", value: "$4,291", trend: -3.2)
                        .staggered(index: 1)
                }
                .padding(.horizontal, Spacing.lg)
            }
        }
    }
}
```

### Collection Screen
Uses `ChromelessNavContainer` + `matchedGeometryEffect`. Switches on `tokens.collectionStyle`:
- `.magazine`: full-width cards with hero images, matchedGeometryEffect for detail
- `.floatingDepth`: FloatingCard with title/subtitle
- `.staggeredReveal`: PremiumCard with `.staggered(index:)` animation

All items use custom tap handling (not NavigationLink).

```swift
struct CollectionScreen: View {
    let items: [Item]
    @Namespace private var heroNamespace
    @State private var selectedItem: Item? = nil
    @Environment(\.strategyTokens) private var tokens
    @Environment(\.colors) private var colors

    var body: some View {
        ChromelessNavContainer(title: "Items") {
            ScrollView {
                LazyVStack(spacing: Spacing.md) {
                    ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                        collectionItem(item, index: index)
                            .onTapGesture {
                                withAnimation(AnimationTokens.springSmooth) {
                                    selectedItem = item
                                }
                            }
                    }
                }
                .padding(.horizontal, Spacing.lg)
            }
        }
    }

    @ViewBuilder
    private func collectionItem(_ item: Item, index: Int) -> some View {
        switch tokens.collectionStyle {
        case .magazine:
            ZStack(alignment: .bottomLeading) {
                if let image = item.heroImage {
                    image.resizable().scaledToFill().frame(height: 220).clipped()
                }
                LinearGradient(colors: [.clear, .black.opacity(0.7)],
                    startPoint: .center, endPoint: .bottom)
                Text(item.title).typography(TypographyTokens.headingH3)
                    .foregroundStyle(.white).padding(Spacing.lg)
            }
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
            .matchedGeometryEffect(id: item.id, in: heroNamespace)

        case .floatingDepth:
            FloatingCard {
                HStack {
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(item.title).typography(TypographyTokens.bodyMedium)
                        if let subtitle = item.subtitle {
                            Text(subtitle).typography(TypographyTokens.caption)
                                .foregroundStyle(colors.foregroundSecondary)
                        }
                    }
                    Spacer()
                }
            }
            .matchedGeometryEffect(id: item.id, in: heroNamespace)

        case .staggeredReveal:
            PremiumCard(style: .elevated) {
                HStack {
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(item.title).typography(TypographyTokens.bodyMedium)
                        if let subtitle = item.subtitle {
                            Text(subtitle).typography(TypographyTokens.caption)
                                .foregroundStyle(colors.foregroundSecondary)
                        }
                    }
                    Spacer()
                }
            }
            .staggered(index: index)
            .matchedGeometryEffect(id: item.id, in: heroNamespace)
        }
    }
}
```

---

## Accessibility Utilities

### Reduce Motion Helper
```swift
struct ReduceMotionModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var animation: Animation

    func body(content: Content) -> some View {
        content.animation(reduceMotion ? .easeInOut(duration: 0.1) : animation)
    }
}

extension View {
    func motionSafe(_ animation: Animation) -> some View {
        modifier(ReduceMotionModifier(animation: animation))
    }
}
```

### Accessibility Checklist

Every component must pass:
1. **VoiceOver** — interactive elements have `.accessibilityLabel` and `.accessibilityHint`
2. **Dynamic Type** — text scales without truncation or overlap
3. **Color contrast** — 4.5:1 body text, 3:1 large text
4. **Touch targets** — 44x44pt minimum
5. **Reduce Motion** — respect `accessibilityReduceMotion` for spring animations
6. **Semantic roles** — `.isButton`, `.isToggle`, `.isHeader` as appropriate
