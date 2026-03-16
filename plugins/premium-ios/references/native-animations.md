# Native SwiftUI Animations Reference
Replaces Lottie, Pow, and swiftui-navigation-transitions. Production-ready Swift, iOS 17+.

## 1. Lottie Replacements (Complex Animations)

### PulseAnimation (loading/status indicator)
TimelineView with time-based phase calculations. Concentric expanding/fading circles.
```swift
struct PulseAnimation: View {
    var color: Color = .blue
    var body: some View {
        TimelineView(.animation(minimumInterval: 0.016)) { timeline in
            let now = timeline.date.timeIntervalSinceReferenceDate
            Canvas { context, size in
                let center = CGPoint(x: size.width / 2, y: size.height / 2)
                let maxR = min(size.width, size.height) / 2
                for ring in 0..<3 {
                    let phase = (now + Double(ring) * 0.4).truncatingRemainder(dividingBy: 1.2) / 1.2
                    let r = maxR * phase
                    let rect = CGRect(x: center.x - r, y: center.y - r, width: r * 2, height: r * 2)
                    context.fill(Path(ellipseIn: rect), with: .color(color.opacity((1.0 - phase) * 0.6)))
                }
            }
        }.frame(width: 80, height: 80)
    }
}
```
### WaveAnimation (decorative background)
Canvas with sine wave path drawing and animated phase offset.
```swift
struct WaveAnimation: View {
    var color: Color = .blue; var amplitude: CGFloat = 10; var frequency: CGFloat = 2
    var body: some View {
        TimelineView(.animation(minimumInterval: 0.016)) { timeline in
            let phase = timeline.date.timeIntervalSinceReferenceDate * 2
            Canvas { context, size in
                for layer in 0..<3 {
                    var path = Path(); path.move(to: CGPoint(x: 0, y: size.height * 0.5))
                    for x in stride(from: 0, through: size.width, by: 2) {
                        let y = size.height * 0.5 + amplitude * sin(x / size.width * .pi * frequency * 2 + phase + Double(layer) * 0.8)
                        path.addLine(to: CGPoint(x: x, y: y))
                    }
                    path.addLine(to: CGPoint(x: size.width, y: size.height))
                    path.addLine(to: CGPoint(x: 0, y: size.height)); path.closeSubpath()
                    context.fill(path, with: .color(color.opacity(0.15 - Double(layer) * 0.04)))
                } } } } }
```
### FloatingParticles (celebration/ambient)
Canvas with per-particle seeded positions and gentle floating motion via sin/cos offsets.
```swift
struct FloatingParticles: View {
    var count: Int = 20; var color: Color = .white
    var body: some View {
        TimelineView(.animation(minimumInterval: 0.016)) { timeline in
            let t = timeline.date.timeIntervalSinceReferenceDate
            Canvas { context, size in
                for i in 0..<count {
                    let s = Double(i * 7 + 3)
                    let bx = (s * 13.37).truncatingRemainder(dividingBy: 1.0) * size.width
                    let by = (s * 7.91).truncatingRemainder(dividingBy: 1.0) * size.height
                    let r = 2 + (s * 3.1).truncatingRemainder(dividingBy: 3.0)
                    let rect = CGRect(x: bx + sin(t * 0.5 + s) * 8 - r, y: by + cos(t * 0.3 + s * 1.5) * 6 - r, width: r * 2, height: r * 2)
                    context.fill(Path(ellipseIn: rect), with: .color(color.opacity(0.3 + 0.3 * sin(t + s))))
                } } } } }
```
### SuccessCheckmark (completion feedback)
Animated checkmark drawing using `trim(from:to:)` on a Path.
```swift
struct SuccessCheckmark: View {
    @State private var trimEnd: CGFloat = 0
    var body: some View {
        Path { p in p.move(to: CGPoint(x: 18, y: 40)); p.addLine(to: CGPoint(x: 34, y: 56)); p.addLine(to: CGPoint(x: 62, y: 24)) }
            .trim(from: 0, to: trimEnd)
            .stroke(.green, style: StrokeStyle(lineWidth: 4, lineCap: .round, lineJoin: .round))
            .frame(width: 80, height: 80)
            .onAppear { withAnimation(.easeOut(duration: 0.45).delay(0.1)) { trimEnd = 1.0 } }
    }
}
```
### LoadingDots (inline loading indicator)
Three dots with staggered opacity animation.
```swift
struct LoadingDots: View {
    @State private var active = false; var color: Color = .primary
    var body: some View {
        HStack(spacing: 6) {
            ForEach(0..<3, id: \.self) { i in
                Circle().fill(color).frame(width: 8, height: 8).opacity(active ? 1 : 0.3)
                    .animation(.easeInOut(duration: 0.5).repeatForever(autoreverses: true).delay(Double(i) * 0.15), value: active)
            }
        }.onAppear { active = true }
    }
}
```

## 2. Pow Replacements (Micro-interaction Effects)

### SprayEffect
Multiple circles radiating outward from center using angle-based positioning.
```swift
struct SprayEffect: ViewModifier {
    var trigger: Bool; var color: Color = .blue; @State private var isActive = false
    func body(content: Content) -> some View {
        content.overlay {
            ForEach(0..<8, id: \.self) { i in
                Circle().fill(color.opacity(isActive ? 0 : 0.8)).frame(width: 6)
                    .offset(x: isActive ? cos(Double(i) * .pi / 4) * 30 : 0,
                            y: isActive ? sin(Double(i) * .pi / 4) * 30 : 0)
                    .scaleEffect(isActive ? 0.01 : 1)
            }
        }.onChange(of: trigger) { isActive = false; withAnimation(.easeOut(duration: 0.5)) { isActive = true } }
    }
}
extension View {
    func sprayEffect(trigger: Bool, color: Color = .blue) -> some View { modifier(SprayEffect(trigger: trigger, color: color)) }
}
```
### RiseEffect
Content moves upward and fades out.
```swift
struct RiseEffect: ViewModifier {
    var trigger: Bool; @State private var rising = false
    func body(content: Content) -> some View {
        content.opacity(rising ? 0 : 1).offset(y: rising ? -30 : 0).onChange(of: trigger) {
            rising = false; withAnimation(.easeOut(duration: 0.4)) { rising = true }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { rising = false }
        }
    }
}
extension View { func riseEffect(trigger: Bool) -> some View { modifier(RiseEffect(trigger: trigger)) } }
```
### GlowEffect
Expanding blurred circle behind content.
```swift
struct GlowEffect: ViewModifier {
    var trigger: Bool; var color: Color = .blue; @State private var glowing = false
    func body(content: Content) -> some View {
        content.background {
            Circle().fill(color.opacity(glowing ? 0 : 0.4)).scaleEffect(glowing ? 2.5 : 0.5).blur(radius: glowing ? 20 : 0)
        }.onChange(of: trigger) { glowing = false; withAnimation(.easeOut(duration: 0.6)) { glowing = true } }
    }
}
extension View { func glowEffect(trigger: Bool, color: Color = .blue) -> some View { modifier(GlowEffect(trigger: trigger, color: color)) } }
```
### ShakeEffect
Sequential horizontal offsets.
```swift
struct ShakeEffect: ViewModifier {
    var trigger: Bool; @State private var offset: CGFloat = 0
    func body(content: Content) -> some View {
        content.offset(x: offset).onChange(of: trigger) {
            for (v, d) in [(-8.0, 0.05), (7.0, 0.10), (-5.0, 0.15), (4.0, 0.20), (-2.0, 0.25), (0.0, 0.30)] as [(CGFloat, Double)] {
                DispatchQueue.main.asyncAfter(deadline: .now() + d) { withAnimation(.linear(duration: 0.05)) { offset = v } }
            } } } }
extension View { func shakeEffect(trigger: Bool) -> some View { modifier(ShakeEffect(trigger: trigger)) } }
```
### IrisTransition
Circle mask expanding from center. Use as a custom transition.
```swift
struct IrisTransition: ViewModifier {
    var progress: CGFloat
    func body(content: Content) -> some View { content.clipShape(Circle().scale(progress)) }
}
extension AnyTransition {
    static var iris: AnyTransition { .modifier(active: IrisTransition(progress: 0), identity: IrisTransition(progress: 1.2)) }
}
```
### BounceEffect
Scale up then settle back with spring.
```swift
struct BounceEffect: ViewModifier {
    var trigger: Bool; @State private var scale: CGFloat = 1
    func body(content: Content) -> some View {
        content.scaleEffect(scale).onChange(of: trigger) {
            withAnimation(.spring(response: 0.3, dampingFraction: 0.4)) { scale = 1.25 }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) {
                withAnimation(.spring(response: 0.25, dampingFraction: 0.5)) { scale = 1.0 } } } } }
extension View { func bounceEffect(trigger: Bool) -> some View { modifier(BounceEffect(trigger: trigger)) } }
```
### ConfettiEffect
Particle burst with random colors and positions.
```swift
struct ConfettiEffect: ViewModifier {
    var trigger: Bool
    @State private var particles: [(id: Int, x: CGFloat, y: CGFloat, color: Color, rot: Double)] = []
    @State private var isActive = false
    private static let colors: [Color] = [.red, .blue, .green, .yellow, .orange, .pink, .purple]
    func body(content: Content) -> some View {
        content.overlay {
            ForEach(particles, id: \.id) { p in
                Rectangle().fill(p.color).frame(width: 6, height: 6).rotationEffect(.degrees(isActive ? p.rot : 0))
                    .offset(x: isActive ? p.x : 0, y: isActive ? p.y : 0).opacity(isActive ? 0 : 1).scaleEffect(isActive ? 0.3 : 1)
            }
        }.onChange(of: trigger) {
            particles = (0..<20).map { i in
                let a = Double.random(in: 0...(2 * .pi)); let d = CGFloat.random(in: 40...100)
                return (i, cos(a) * d, sin(a) * d - 30, Self.colors[i % Self.colors.count], Double.random(in: 180...540))
            }; isActive = false; withAnimation(.easeOut(duration: 0.8)) { isActive = true }
        } } }
extension View { func confettiEffect(trigger: Bool) -> some View { modifier(ConfettiEffect(trigger: trigger)) } }
```

## 3. Navigation Transitions (replaces swiftui-navigation-transitions)

### matchedGeometryEffect for hero transitions
```swift
@Namespace private var heroNamespace
// In list:
Image("photo").matchedGeometryEffect(id: item.id, in: heroNamespace)
    .onTapGesture { withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) { selectedItem = item } }
// In detail (toggled with withAnimation):
Image("photo").matchedGeometryEffect(id: item.id, in: heroNamespace)
    .onTapGesture { withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) { selectedItem = nil } }
```
### Custom NavigationStack transitions
Use `.navigationTransition(.zoom(sourceID:in:))` on iOS 18+. For iOS 17, conditional presentation:
```swift
struct CustomNavContainer<L: View, D: View>: View {
    @Binding var showDetail: Bool; var list: L; var detail: D
    var body: some View {
        ZStack {
            list.opacity(showDetail ? 0 : 1)
            if showDetail {
                detail.transition(.asymmetric(
                    insertion: .move(edge: .trailing).combined(with: .opacity),
                    removal: .move(edge: .trailing).combined(with: .opacity)))
            }
        }.animation(.spring(response: 0.35, dampingFraction: 0.85), value: showDetail)
    }
}
```
### Swipe-to-dismiss gesture
DragGesture with threshold-based dismiss for modal presentations.
```swift
struct SwipeToDismiss: ViewModifier {
    @Binding var isPresented: Bool; @State private var offset: CGSize = .zero; var threshold: CGFloat = 150
    func body(content: Content) -> some View {
        content.offset(y: max(offset.height, 0)).opacity(1 - Double(max(offset.height, 0)) / 400)
            .gesture(DragGesture().onChanged { offset = $0.translation }.onEnded { v in
                if v.translation.height > threshold { withAnimation(.easeOut(duration: 0.25)) { isPresented = false } }
                withAnimation(.spring()) { offset = .zero }
            })
    }
}
```
### Page transition presets
Pre-built transitions: slideFromRight, slideFromBottom, fade, scale, iris.
```swift
extension AnyTransition {
    static var slideFromRight: AnyTransition { .asymmetric(insertion: .move(edge: .trailing), removal: .move(edge: .leading)) }
    static var slideFromBottom: AnyTransition { .asymmetric(insertion: .move(edge: .bottom), removal: .opacity) }
    static var scaleUp: AnyTransition { .scale(scale: 0.85).combined(with: .opacity) }
}
```

## 4. Animation Utilities

### Staggered animation helper
```swift
struct StaggeredModifier: ViewModifier {
    var index: Int; @State private var appeared = false
    func body(content: Content) -> some View {
        content.opacity(appeared ? 1 : 0).offset(y: appeared ? 0 : 20)
            .animation(.spring(response: 0.4, dampingFraction: 0.75).delay(Double(index) * 0.05), value: appeared)
            .onAppear { appeared = true }
    }
}
extension View { func staggered(index: Int) -> some View { modifier(StaggeredModifier(index: index)) } }
```
### Haptic feedback integration
Pair animations with UIImpactFeedbackGenerator for physical feedback on effects.
```swift
enum HapticManager {
    static func impact(_ style: UIImpactFeedbackGenerator.FeedbackStyle = .medium) { UIImpactFeedbackGenerator(style: style).impactOccurred() }
    static func notification(_ type: UINotificationFeedbackGenerator.FeedbackType) { UINotificationFeedbackGenerator().notificationOccurred(type) }
    static func selection() { UISelectionFeedbackGenerator().selectionChanged() }
}
// Usage: pair with any animation trigger
Button("Save") { HapticManager.notification(.success); withAnimation { showCheck = true } }
```
