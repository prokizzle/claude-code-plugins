# Native SwiftUI UI Kit Reference

Components that have **no native SwiftUI equivalent** and benefit from customization. For buttons, toggles, sliders, pickers, search, tabs, sheets, and alerts — use native controls with `.tint(colors.primary)` to preserve Liquid Glass and platform behavior.

All components read from `@Environment(\.colors)` and use tokens from `native-design-tokens.md`. Base components (PremiumCard, PremiumTextField, PremiumBadge, PremiumAvatar, PremiumSkeleton, ToastManager, PremiumProgressBar, PremiumStatCard) are in `native-components.md`.

---

## ButtonStyles (use with native Button)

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
Styled row with icon badge, subtitle, trailing text, and chevron. Use inside native `List`.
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

### PremiumSectionHeader
Section label with optional action button and badge count.
```swift
struct PremiumSectionHeader: View {
    let title: String
    var action: (label: String, handler: () -> Void)? = nil
    var badge: Int? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        HStack {
            Text(title)
                .typography(TypographyTokens.caption)
                .foregroundStyle(colors.foregroundSecondary)
                .textCase(.uppercase)
                .tracking(0.8)
            if let badge {
                PremiumBadge.counter(badge)
            }
            Spacer()
            if let action {
                Button(action.label, action: action.handler)
                    .typography(TypographyTokens.caption)
                    .foregroundStyle(colors.primary)
            }
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.sm)
    }
}
```

### PremiumEmptyState
Centered placeholder for empty collections with icon, message, and optional CTA.
```swift
struct PremiumEmptyState: View {
    let icon: String
    let title: String
    let message: String
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        VStack(spacing: Spacing.lg) {
            Image(systemName: icon)
                .font(.system(size: 48))
                .foregroundStyle(colors.foregroundSecondary.opacity(0.5))
            VStack(spacing: Spacing.xs) {
                Text(title)
                    .typography(TypographyTokens.headingH3)
                    .foregroundStyle(colors.foreground)
                Text(message)
                    .typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foregroundSecondary)
                    .multilineTextAlignment(.center)
            }
            if let actionTitle, let action {
                Button(actionTitle, action: action)
                    .buttonStyle(PrimaryButtonStyle())
                    .frame(maxWidth: 200)
            }
        }
        .padding(Spacing.xxl)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
```

### PremiumChip
Dismissible filter tag. No native equivalent.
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

## Navigation Components

### SettingsRow
Icon-badged label for use inside native `List` with `NavigationLink` or `Toggle`.
```swift
struct SettingsRow: View {
    let icon: String
    let iconColor: Color
    let title: String

    @Environment(\.colors) private var colors

    var body: some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: icon)
                .font(.body)
                .foregroundStyle(.white)
                .frame(width: 28, height: 28)
                .background(iconColor)
                .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
            Text(title)
                .typography(TypographyTokens.bodyMedium)
                .foregroundStyle(colors.foreground)
        }
    }
}
```

Usage inside native `List` — `NavigationLink` and `Toggle` provide their own trailing chevron/switch:
```swift
List {
    Section("Preferences") {
        NavigationLink { AppearanceView() } label: {
            SettingsRow(icon: "paintbrush.fill", iconColor: .blue, title: "Appearance")
        }
        Toggle(isOn: $notifications) {
            SettingsRow(icon: "bell.fill", iconColor: .red, title: "Notifications")
        }
        .tint(colors.primary)
    }
    Section("About") {
        NavigationLink { PrivacyView() } label: {
            SettingsRow(icon: "lock.fill", iconColor: .green, title: "Privacy")
        }
    }
}
.listStyle(.insetGrouped)
```

---

## Screen Patterns

### Settings (native List + Toggle + NavigationLink)
```swift
struct SettingsView: View {
    @Environment(\.colors) private var colors
    @State private var notificationsEnabled = true

    var body: some View {
        List {
            Section("Preferences") {
                NavigationLink { ThemeSwitcherView() } label: {
                    SettingsRow(icon: "paintbrush.fill", iconColor: colors.primary, title: "Appearance")
                }
                Toggle(isOn: $notificationsEnabled) {
                    SettingsRow(icon: "bell.fill", iconColor: colors.info, title: "Notifications")
                }
                .tint(colors.primary)
            }
            Section("About") {
                NavigationLink { Text("Privacy") } label: {
                    SettingsRow(icon: "lock.fill", iconColor: .green, title: "Privacy")
                }
                NavigationLink { Text("Help") } label: {
                    SettingsRow(icon: "questionmark.circle.fill", iconColor: .orange, title: "Help & Support")
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Settings")
    }
}
```

### Dashboard (ScrollView + Premium content components)
```swift
struct DashboardView: View {
    @Environment(\.colors) private var colors

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.lg) {
                PremiumSectionHeader(title: "Overview", action: (label: "See All", handler: {}))

                LazyVGrid(columns: [
                    GridItem(.flexible(), spacing: Spacing.md),
                    GridItem(.flexible(), spacing: Spacing.md)
                ], spacing: Spacing.md) {
                    PremiumStatCard(title: "Sessions", value: "1,284", trend: 12.5, icon: "chart.bar.fill")
                    PremiumStatCard(title: "Revenue", value: "$4,291", trend: -3.2, icon: "dollarsign.circle.fill")
                }
                .padding(.horizontal, Spacing.lg)

                PremiumSectionHeader(title: "Recent Activity")

                LazyVStack(spacing: 0) {
                    ForEach(0..<5, id: \.self) { i in
                        PremiumListRow(
                            title: "Activity \(i + 1)",
                            subtitle: "2 hours ago",
                            leadingIcon: "circle.fill"
                        )
                        if i < 4 { Divider().padding(.leading, Spacing.xl + Spacing.lg) }
                    }
                }
                .background(colors.surface)
                .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
                .padding(.horizontal, Spacing.lg)
            }
            .padding(.vertical, Spacing.lg)
        }
        .background(colors.background)
        .navigationTitle("Dashboard")
    }
}
```

### List (native .searchable + PremiumEmptyState)
```swift
struct ItemListView: View {
    let items: [Item]
    @State private var searchText = ""
    @Environment(\.colors) private var colors

    private var filtered: [Item] {
        searchText.isEmpty ? items : items.filter {
            $0.title.localizedCaseInsensitiveContains(searchText)
        }
    }

    var body: some View {
        Group {
            if filtered.isEmpty {
                PremiumEmptyState(
                    icon: "tray",
                    title: "Nothing here yet",
                    message: "Items you add will appear here."
                )
            } else {
                List(filtered) { item in
                    NavigationLink(value: item) {
                        PremiumListRow(
                            title: item.title,
                            subtitle: item.subtitle,
                            leadingIcon: item.icon,
                            showChevron: false // NavigationLink adds its own
                        )
                    }
                    .listRowInsets(EdgeInsets())
                }
                .listStyle(.plain)
            }
        }
        .searchable(text: $searchText, prompt: "Search items")
        .navigationTitle("Items")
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
