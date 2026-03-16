# Native SwiftUI Component Library

Production-ready components for iOS 17+. All read colors from `@Environment(\.colors)` (see native-design-tokens.md and native-theme-engine.md).

## 1. PremiumButton

```swift
struct PremiumButton: View {
    enum Variant { case primary, secondary, destructive, ghost }
    enum Size: CGFloat { case small = 32, medium = 40, large = 48 }

    let title: String
    var variant: Variant = .primary
    var size: Size = .medium
    var isLoading: Bool = false
    var isDisabled: Bool = false
    let action: () -> Void

    @Environment(\.colors) private var colors
    @State private var isPressed = false

    init(_ title: String, variant: Variant = .primary, size: Size = .medium,
         isLoading: Bool = false, isDisabled: Bool = false, action: @escaping () -> Void) {
        self.title = title; self.variant = variant; self.size = size
        self.isLoading = isLoading; self.isDisabled = isDisabled; self.action = action
    }

    var body: some View {
        Button(action: action) {
            Group {
                if isLoading {
                    ProgressView().tint(fgColor)
                } else {
                    Text(title).typography(TypographyTokens.buttonLabel)
                }
            }
            .frame(maxWidth: .infinity, minHeight: size.rawValue)
        }
        .foregroundStyle(fgColor)
        .background(bgColor)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.md))
        .overlay(variant == .ghost || variant == .secondary
            ? RoundedRectangle(cornerRadius: CornerRadius.md).stroke(borderColor) : nil)
        .scaleEffect(isPressed ? 0.98 : 1)
        .animation(.spring(response: 0.3, dampingFraction: 0.7), value: isPressed)
        .disabled(isDisabled || isLoading)
        .opacity(isDisabled ? 0.5 : 1)
        .onLongPressGesture(minimumDuration: .infinity, pressing: { isPressed = $0 }, perform: {})
    }

    private var bgColor: Color {
        switch variant {
        case .primary: colors.primary
        case .secondary: colors.surface
        case .destructive: colors.error
        case .ghost: .clear
        }
    }
    private var fgColor: Color {
        switch variant {
        case .primary, .destructive: .white
        case .secondary: colors.primary
        case .ghost: colors.foreground
        }
    }
    private var borderColor: Color {
        variant == .secondary ? colors.border : colors.border.opacity(0.3)
    }
}
```

## 2. PremiumCard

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

## 8. PremiumToggle, PremiumCheckbox, PremiumRadio

```swift
struct PremiumToggle: View {
    @Binding var isOn: Bool
    @Environment(\.colors) private var colors
    var body: some View {
        Capsule().fill(isOn ? colors.primary : colors.border).frame(width: 50, height: 30)
            .overlay(alignment: isOn ? .trailing : .leading) {
                Circle().fill(.white).frame(width: 26, height: 26).padding(2)
            }
            .animation(.spring(response: 0.3, dampingFraction: 0.7), value: isOn)
            .onTapGesture { isOn.toggle() }
    }
}

struct PremiumCheckbox: View {
    @Binding var isChecked: Bool
    @Environment(\.colors) private var colors
    var body: some View {
        RoundedRectangle(cornerRadius: CornerRadius.sm).fill(isChecked ? colors.primary : .clear)
            .frame(width: 22, height: 22)
            .overlay(RoundedRectangle(cornerRadius: CornerRadius.sm).stroke(isChecked ? colors.primary : colors.border, lineWidth: 2))
            .overlay(isChecked ? Image(systemName: "checkmark").font(.caption.bold()).foregroundStyle(.white) : nil)
            .animation(.spring(response: 0.3, dampingFraction: 0.7), value: isChecked)
            .onTapGesture { isChecked.toggle() }
    }
}

struct PremiumRadio: View {
    let isSelected: Bool
    var onTap: () -> Void = {}
    @Environment(\.colors) private var colors
    var body: some View {
        Circle().stroke(isSelected ? colors.primary : colors.border, lineWidth: 2).frame(width: 22, height: 22)
            .overlay(isSelected ? Circle().fill(colors.primary).frame(width: 12, height: 12) : nil)
            .animation(.spring(response: 0.3, dampingFraction: 0.7), value: isSelected)
            .onTapGesture { onTap() }
    }
}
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

## 10. PremiumStatCard

```swift
struct PremiumStatCard: View {
    let title: String
    let value: String
    var trend: Double? = nil   // e.g. 12.5 for +12.5%
    var icon: String? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        PremiumCard(style: .elevated) {
            HStack {
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text(title).typography(TypographyTokens.caption).foregroundStyle(colors.foregroundSecondary)
                    Text(value).typography(TypographyTokens.headingH3).foregroundStyle(colors.foreground)
                    if let trend {
                        HStack(spacing: Spacing.xxs) {
                            Image(systemName: trend >= 0 ? "arrow.up.right" : "arrow.down.right")
                            Text(String(format: "%+.1f%%", trend))
                        }
                        .typography(TypographyTokens.caption)
                        .foregroundStyle(trend >= 0 ? colors.success : colors.error)
                    }
                }
                Spacer()
                if let icon {
                    Image(systemName: icon).font(.title2).foregroundStyle(colors.primary.opacity(0.7))
                }
            }
        }
    }
}
```
