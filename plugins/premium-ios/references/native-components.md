# Native SwiftUI Component Library

Production-ready components for iOS 17+. All read colors from `@Environment(\.colors)` (see native-design-tokens.md and native-theme-engine.md).

**Native-first principle:** Use native `Button`, `Toggle`, `Slider`, `Picker`, `.searchable`, `.sheet`, `.confirmationDialog`, `TabView` directly — they get free Liquid Glass on iOS 26+ and built-in accessibility. Custom components below exist only where SwiftUI has no equivalent or the product has a strong reason to diverge. See `native-ui-kit.md` for ButtonStyles and additional components.

Do not wrap every settings row, form section, or ordinary list cell in a branded card just because the component exists. Custom surfaces should signal importance, grouping, or brand character — not decorate everything equally.

## 1. ButtonStyles (use with native Button)

Prefer `ButtonStyle` conformances over custom button views to preserve native `Button` behavior and Liquid Glass:

```swift
// See native-ui-kit.md for full implementations:
// PrimaryButtonStyle, SecondaryButtonStyle, DestructiveButtonStyle, GhostButtonStyle

// Usage:
Button("Continue") { doAction() }
    .buttonStyle(PrimaryButtonStyle())

Button("Delete", role: .destructive) { delete() }
    .buttonStyle(DestructiveButtonStyle())
```

## 2. PremiumCard

Use `PremiumCard` for product-significant surfaces, grouped content, or tappable summaries. Do **not** make it the default container for every screen.

```swift
struct PremiumCard<Content: View>: View {
    enum Style { case elevated, outlined, filled }

    let style: Style
    var cornerRadius: CGFloat = CornerRadius.lg
    var padding: CGFloat = Spacing.lg
    var onTap: (() -> Void)? = nil
    @ViewBuilder let content: Content

    @Environment(\.colors) private var colors
    @State private var isPressed = false

    var body: some View {
        Group {
            if let onTap {
                Button(action: onTap) { cardBody }
                    .buttonStyle(.plain)
                    .onLongPressGesture(minimumDuration: .infinity, pressing: { isPressed = $0 }, perform: {})
            } else { cardBody }
        }
        .scaleEffect(isPressed ? 0.98 : 1)
        .animation(AnimationTokens.fast, value: isPressed)
    }

    private var cardBody: some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(bgColor)
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
            .overlay(style == .outlined
                ? RoundedRectangle(cornerRadius: cornerRadius).stroke(colors.border) : nil)
            .elevation(style == .elevated ? ShadowTokens.level2 : ShadowTokens.level1)
    }

    private var bgColor: Color {
        style == .filled ? colors.surfaceVariant : colors.surface
    }
}
```

## 3. PremiumTextField

```swift
struct PremiumTextField: View {
    enum Validation { case idle, valid, error(String) }

    let label: String
    @Binding var text: String
    var validation: Validation = .idle
    var leadingIcon: String? = nil
    var trailingIcon: String? = nil

    @Environment(\.colors) private var colors
    @FocusState private var isFocused: Bool

    init(_ label: String, text: Binding<String>, validation: Validation = .idle,
         leadingIcon: String? = nil, trailingIcon: String? = nil) {
        self.label = label; self._text = text; self.validation = validation
        self.leadingIcon = leadingIcon; self.trailingIcon = trailingIcon
    }

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text(label).typography(TypographyTokens.caption).foregroundStyle(colors.foregroundSecondary)
            HStack(spacing: Spacing.sm) {
                if let leadingIcon { Image(systemName: leadingIcon).foregroundStyle(iconColor) }
                TextField(label, text: $text).focused($isFocused)
                if let trailingIcon { Image(systemName: trailingIcon).foregroundStyle(iconColor) }
            }
            .padding(.horizontal, Spacing.md).frame(height: 44)
            .background(colors.surface)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
            .overlay(RoundedRectangle(cornerRadius: CornerRadius.md).stroke(borderColor, lineWidth: isFocused ? 2 : 1))
            if case .error(let msg) = validation {
                Text(msg).typography(TypographyTokens.caption).foregroundStyle(colors.error)
            }
        }
    }

    private var borderColor: Color {
        switch validation {
        case .valid: colors.success
        case .error: colors.error
        case .idle: isFocused ? colors.borderFocus : colors.border
        }
    }
    private var iconColor: Color {
        isFocused ? colors.primary : colors.foregroundSecondary
    }
}
```

## 4. PremiumBadge

```swift
struct PremiumBadge: View {
    enum StatusType { case success, warning, error, info }
    enum Kind { case status(StatusType, String), counter(Int), label(String) }

    let kind: Kind
    @Environment(\.colors) private var colors

    static func status(_ type: StatusType, _ text: String) -> PremiumBadge { .init(kind: .status(type, text)) }
    static func counter(_ count: Int) -> PremiumBadge { .init(kind: .counter(count)) }
    static func label(_ text: String) -> PremiumBadge { .init(kind: .label(text)) }

    var body: some View {
        switch kind {
        case .status(let type, let text):
            HStack(spacing: Spacing.xs) {
                Circle().fill(statusColor(type)).frame(width: 8, height: 8)
                Text(text).typography(TypographyTokens.caption)
            }.padding(.horizontal, Spacing.sm).padding(.vertical, Spacing.xs)
            .background(statusColor(type).opacity(0.12)).clipShape(Capsule())
        case .counter(let n):
            Text("\(min(n, 99))\(n > 99 ? "+" : "")")
                .typography(TypographyTokens.caption).foregroundStyle(.white)
                .frame(minWidth: 20, minHeight: 20)
                .background(colors.error).clipShape(Circle())
        case .label(let text):
            Text(text).typography(TypographyTokens.caption).foregroundStyle(colors.primary)
                .padding(.horizontal, Spacing.sm).padding(.vertical, Spacing.xs)
                .background(colors.primary.opacity(0.12)).clipShape(Capsule())
        }
    }

    private func statusColor(_ type: StatusType) -> Color {
        switch type { case .success: colors.success; case .warning: colors.warning; case .error: colors.error; case .info: colors.info }
    }
}
```

## 5. PremiumAvatar

```swift
struct PremiumAvatar: View {
    var initials: String? = nil
    var image: Image? = nil
    var size: CGFloat = 40
    var isOnline: Bool? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            Group {
                if let image { image.resizable().scaledToFill() }
                else { Text(initials ?? "").font(.system(size: size * 0.4, weight: .semibold)).foregroundStyle(.white) }
            }
            .frame(width: size, height: size)
            .background(colors.primary.opacity(0.8))
            .clipShape(Circle())
            if let isOnline {
                Circle().fill(isOnline ? Color.green : Color.gray)
                    .frame(width: size * 0.28, height: size * 0.28)
                    .overlay(Circle().stroke(colors.background, lineWidth: 2))
            }
        }
    }
}
```

## 6. PremiumSkeleton

```swift
struct PremiumSkeleton: View {
    var height: CGFloat = 16
    var cornerRadius: CGFloat = CornerRadius.sm
    @State private var offset: CGFloat = -1

    var body: some View {
        RoundedRectangle(cornerRadius: cornerRadius)
            .fill(Color.gray.opacity(0.15))
            .frame(height: height)
            .overlay(
                LinearGradient(colors: [.clear, .white.opacity(0.4), .clear],
                               startPoint: .leading, endPoint: .trailing)
                .offset(x: offset * 200)
                .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
            )
            .onAppear { withAnimation(.linear(duration: 1.5).repeatForever(autoreverses: false)) { offset = 1 } }
    }
}

struct PremiumSkeletonCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            PremiumSkeleton(height: 20, cornerRadius: CornerRadius.sm)
            PremiumSkeleton(height: 14).frame(maxWidth: .infinity).padding(.trailing, 40)
            PremiumSkeleton(height: 14).frame(maxWidth: .infinity).padding(.trailing, 80)
        }
        .padding(Spacing.lg)
        .background(Color.gray.opacity(0.05))
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
    }
}
```

## 7. ToastManager + PremiumToast

```swift
@Observable
final class ToastManager {
    struct Toast: Identifiable {
        let id = UUID()
        let message: String
        let type: ToastType
        var action: (String, () -> Void)? = nil
        var duration: TimeInterval = 3
    }
    enum ToastType { case success, error, warning, info }

    var queue: [Toast] = []

    func show(_ message: String, type: ToastType = .info, duration: TimeInterval = 3,
              action: (String, () -> Void)? = nil) {
        let toast = Toast(message: message, type: type, action: action, duration: duration)
        queue.append(toast)
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(duration))
            queue.removeAll { $0.id == toast.id }
        }
    }
}

struct PremiumToast: View {
    let toast: ToastManager.Toast
    @Environment(\.colors) private var colors

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: iconName).foregroundStyle(iconColor)
            Text(toast.message).typography(TypographyTokens.bodySmall).foregroundStyle(colors.foreground)
            Spacer()
            if let (label, action) = toast.action {
                Button(label, action: action).font(.subheadline.weight(.semibold)).foregroundStyle(iconColor)
            }
        }
        .padding(Spacing.md)
        .background(colors.surface)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
        .elevation(ShadowTokens.level3)
        .padding(.horizontal, Spacing.lg)
    }

    private var iconName: String {
        switch toast.type { case .success: "checkmark.circle.fill"; case .error: "xmark.circle.fill"
        case .warning: "exclamationmark.triangle.fill"; case .info: "info.circle.fill" }
    }
    private var iconColor: Color {
        switch toast.type { case .success: colors.success; case .error: colors.error
        case .warning: colors.warning; case .info: colors.info }
    }
}

struct ToastContainer: View {
    let manager: ToastManager
    var body: some View {
        VStack(spacing: Spacing.sm) {
            Spacer()
            ForEach(manager.queue) { toast in
                PremiumToast(toast: toast)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(AnimationTokens.springSmooth, value: manager.queue.count)
    }
}
// Usage: ZStack { ContentView().overlay(ToastContainer(manager: toastManager)) }
```

## 8. Native Controls (use directly)

Use native `Toggle`, `Picker`, and `Slider` with `.tint(colors.primary)` — they get free Liquid Glass on iOS 26+:

```swift
// Toggle — replaces custom PremiumToggle
Toggle("Notifications", isOn: $enabled)
    .tint(colors.primary)

// Picker as radio group — replaces custom PremiumRadio
Picker("Option", selection: $selected) {
    ForEach(options, id: \.self) { Text($0.label) }
}
.pickerStyle(.inline)

// Multi-select — use native List with selection
List(items, selection: $selectedItems) { item in
    Text(item.title)
}
.environment(\.editMode, .constant(.active))
```

## 9. PremiumProgressBar

```swift
struct PremiumProgressBar: View {
    let value: Double // 0...1
    var label: String? = nil
    @Environment(\.colors) private var colors

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            if let label {
                HStack { Text(label).typography(TypographyTokens.caption); Spacer()
                    Text("\(Int(value * 100))%").typography(TypographyTokens.caption) }
                .foregroundStyle(colors.foregroundSecondary)
            }
            GeometryReader { geo in
                Capsule().fill(colors.border.opacity(0.3)).frame(height: 6)
                    .overlay(alignment: .leading) {
                        Capsule().fill(barColor).frame(width: geo.size.width * max(0, min(value, 1)), height: 6)
                    }
            }.frame(height: 6)
        }
        .animation(AnimationTokens.standard, value: value)
    }

    private var barColor: Color {
        if value < 0.33 { return colors.error }
        if value < 0.66 { return colors.warning }
        return colors.success
    }
}
```

## 10. HeroHeader

Full-bleed header with background image or gradient, overlaid title and optional subtitle. Uses `@Environment(\.colors)`. Height parameter (default 280). Gradient overlay for text legibility.

```swift
struct HeroHeader: View {
    let title: String
    var subtitle: String? = nil
    var backgroundImage: Image? = nil
    var height: CGFloat = 280

    @Environment(\.colors) private var colors

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            if let backgroundImage {
                backgroundImage.resizable().scaledToFill()
                    .frame(height: height).clipped()
            } else {
                LinearGradient(colors: [colors.primary, colors.secondary],
                    startPoint: .topLeading, endPoint: .bottomTrailing)
                    .frame(height: height)
            }
            LinearGradient(colors: [.clear, colors.background.opacity(0.9)],
                startPoint: .center, endPoint: .bottom)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(title).typography(TypographyTokens.headingH1).foregroundStyle(.white)
                if let subtitle {
                    Text(subtitle).typography(TypographyTokens.bodyMedium)
                        .foregroundStyle(.white.opacity(0.8))
                }
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.bottom, Spacing.xl)
        }
        .frame(height: height)
    }
}
```

## 11. FloatingCard

Card with depth effect driven by scroll offset. Shadow, scale, and rotation3DEffect shift. Uses `.ultraThinMaterial`.

```swift
struct FloatingCard<Content: View>: View {
    var depth: CGFloat = 0  // -1 to 1, driven by scroll offset
    @ViewBuilder let content: Content

    @Environment(\.colors) private var colors

    var body: some View {
        content
            .padding(Spacing.lg)
            .background(.ultraThinMaterial)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
            .shadow(color: .black.opacity(0.1 + abs(depth) * 0.1),
                    radius: 8 + abs(depth) * 8, y: 4 + abs(depth) * 4)
            .scaleEffect(1.0 - abs(depth) * 0.03)
            .rotation3DEffect(.degrees(depth * 3), axis: (x: 1, y: 0, z: 0))
    }
}
```

## 12. StrategyEmptyState

Empty state using OmniLottie, Nova Canvas illustration, or FloatingParticles fallback. NEVER a bare SF Symbol. Takes optional `lottieAnimation` (LottieManifest enum), optional `illustration` (Image), title, message, optional action.

```swift
struct StrategyEmptyState: View {
    let title: String
    let message: String
    var lottieAnimation: LottieManifest? = nil
    var illustration: Image? = nil
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        VStack(spacing: Spacing.lg) {
            Group {
                if let lottieAnimation {
                    LottieView(animation: .named(lottieAnimation.rawValue))
                        .playing(loopMode: .loop)
                        .frame(width: 200, height: 200)
                } else if let illustration {
                    illustration.resizable().scaledToFit().frame(height: 180)
                } else {
                    FloatingParticles(count: 15, color: colors.primary.opacity(0.4))
                        .frame(width: 200, height: 200)
                }
            }
            VStack(spacing: Spacing.xs) {
                Text(title).typography(TypographyTokens.headingH3)
                    .foregroundStyle(colors.foreground)
                Text(message).typography(TypographyTokens.bodyMedium)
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

## 13. StrategyDashboardCard

Strategy-aware metric card. Replaces PremiumStatCard. Reads `@Environment(\.strategyTokens)` and switches on `tokens.cardStyle`:
- `.fullBleed` (editorial): ZStack with background image or gradient, gradient text overlay, metric content in white
- `.floating` (spatial): VStack with .ultraThinMaterial background, shadow with primary tint
- `.elevated` (cinematic): Uses PremiumCard(style: .elevated), `.contentTransition(.numericText())` on value

All variants show: title (caption), value (headingH2), optional trend arrow with percentage.

```swift
struct StrategyDashboardCard: View {
    let title: String
    let value: String
    var trend: Double? = nil
    var backgroundImage: Image? = nil

    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        switch tokens.cardStyle {
        case .fullBleed: editorialCard
        case .floating: spatialCard
        case .elevated: cinematicCard
        }
    }

    private var editorialCard: some View {
        ZStack(alignment: .bottomLeading) {
            if let backgroundImage {
                backgroundImage.resizable().scaledToFill()
            } else { colors.primary.gradient }
            LinearGradient(colors: [.clear, .black.opacity(0.6)],
                startPoint: .top, endPoint: .bottom)
            metricContent(foreground: .white)
        }
        .frame(height: 180)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
    }

    private var spatialCard: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            metricContent(foreground: colors.foreground)
        }
        .padding(Spacing.lg)
        .background(.ultraThinMaterial)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
        .shadow(color: colors.primary.opacity(0.15), radius: 12, y: 6)
    }

    private var cinematicCard: some View {
        PremiumCard(style: .elevated) {
            metricContent(foreground: colors.foreground)
        }
    }

    private func metricContent(foreground: Color) -> some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text(title).typography(TypographyTokens.caption)
                .foregroundStyle(foreground.opacity(0.7))
            Text(value).typography(TypographyTokens.headingH2)
                .foregroundStyle(foreground)
                .contentTransition(.numericText())
            if let trend {
                HStack(spacing: Spacing.xxs) {
                    Image(systemName: trend >= 0 ? "arrow.up.right" : "arrow.down.right")
                    Text(String(format: "%+.1f%%", trend))
                }
                .typography(TypographyTokens.caption)
                .foregroundStyle(trend >= 0 ? colors.success : colors.error)
            }
        }
        .padding(Spacing.lg)
    }
}
```

## 14. BrandedSettingsCard

Styled settings preference group card. Title as uppercase caption, content in a surface-colored rounded card with elevation.

```swift
struct BrandedSettingsCard<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    @Environment(\.colors) private var colors

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(title)
                .typography(TypographyTokens.caption)
                .foregroundStyle(colors.foregroundSecondary)
                .textCase(.uppercase)
                .tracking(0.8)
                .padding(.horizontal, Spacing.md)
            VStack(spacing: 0) { content }
                .background(colors.surface)
                .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
                .elevation(ShadowTokens.level1)
        }
    }
}
```
