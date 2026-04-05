# SwiftUI Canvas Patterns

Production-ready patterns for SwiftUI `Canvas` — custom drawing, data visualisation, interactive sketching, and animation. Canvas is the default choice for custom 2D rendering in SwiftUI.

---

## GraphicsContext API

### Basic Drawing

```swift
Canvas { context, size in
    // Paths
    let path = Path { p in
        p.move(to: CGPoint(x: 0, y: size.height))
        p.addLine(to: CGPoint(x: size.width / 2, y: 0))
        p.addLine(to: CGPoint(x: size.width, y: size.height))
        p.closeSubpath()
    }
    context.fill(path, with: .color(.blue))
    context.stroke(path, with: .color(.primary), lineWidth: 2)

    // Images
    if let resolved = context.resolve(Image(systemName: "star.fill")) {
        context.draw(resolved, at: CGPoint(x: size.width / 2, y: size.height / 2))
    }

    // Text
    let text = context.resolve(Text("Label").font(.caption))
    context.draw(text, at: CGPoint(x: size.width / 2, y: size.height - 16))
}
```

### Transforms and Clipping

```swift
Canvas { context, size in
    var innerContext = context
    innerContext.translateBy(x: size.width / 2, y: size.height / 2)
    innerContext.rotate(by: .degrees(45))
    innerContext.clip(to: Path(ellipseIn: CGRect(x: -50, y: -50, width: 100, height: 100)))
    innerContext.fill(Path(CGRect(x: -60, y: -60, width: 120, height: 120)), with: .color(.red))
}
```

### Blend Modes and Opacity

```swift
Canvas { context, size in
    var overlay = context
    overlay.blendMode = .multiply
    overlay.opacity = 0.6
    overlay.fill(circlePath, with: .color(.orange))
}
```

---

## Asynchronous Rendering

For expensive draw operations (complex paths, many elements), enable background rendering:

```swift
Canvas(opaque: true, colorMode: .linear, rendersAsynchronously: true) { context, size in
    // Heavy drawing — runs on background thread
    for point in dataPoints {
        context.fill(Path(ellipseIn: rect(for: point)), with: .color(color(for: point)))
    }
}
```

**When to use:** >500 draw operations, or any draw that takes >8ms on target hardware. Trade-off: one frame of latency on first render.

---

## Interactive Drawing

### Drag Gesture + Canvas

```swift
struct SketchView: View {
    @State private var strokes: [Stroke] = []
    @State private var currentPoints: [CGPoint] = []

    var body: some View {
        Canvas { context, size in
            for stroke in strokes {
                let path = Path { p in
                    guard let first = stroke.points.first else { return }
                    p.move(to: first)
                    for point in stroke.points.dropFirst() {
                        p.addLine(to: point)
                    }
                }
                context.stroke(path, with: .color(stroke.color), lineWidth: stroke.width)
            }
        }
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { value in
                    currentPoints.append(value.location)
                }
                .onEnded { _ in
                    let newStroke = Stroke(points: currentPoints, color: .primary, width: 2)
                    strokes = strokes + [newStroke]  // immutable append
                    currentPoints = []
                }
        )
    }
}
```

### Hit Testing

Canvas does not provide built-in hit testing. Maintain a parallel data structure:

```swift
func element(at point: CGPoint) -> ChartElement? {
    elements.first { $0.frame.contains(point) }
}
```

Attach `.onTapGesture` to the Canvas and resolve the tap location against your model.

---

## Data Visualisation Patterns

### Line Chart

```swift
Canvas { context, size in
    guard dataPoints.count > 1 else { return }
    let stepX = size.width / CGFloat(dataPoints.count - 1)
    let maxY = dataPoints.map(\.value).max() ?? 1

    let path = Path { p in
        for (index, point) in dataPoints.enumerated() {
            let x = CGFloat(index) * stepX
            let y = size.height - (CGFloat(point.value) / CGFloat(maxY)) * size.height
            if index == 0 { p.move(to: CGPoint(x: x, y: y)) }
            else { p.addLine(to: CGPoint(x: x, y: y)) }
        }
    }
    context.stroke(path, with: .color(.accentColor), style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
}
```

### Radial Gauge

```swift
Canvas { context, size in
    let center = CGPoint(x: size.width / 2, y: size.height / 2)
    let radius = min(size.width, size.height) / 2 - 16
    let startAngle = Angle.degrees(135)
    let endAngle = Angle.degrees(405)
    let progressAngle = startAngle + (endAngle - startAngle) * progress

    // Background arc
    let bgPath = Path { p in
        p.addArc(center: center, radius: radius, startAngle: startAngle, endAngle: endAngle, clockwise: false)
    }
    context.stroke(bgPath, with: .color(.secondary.opacity(0.3)), lineWidth: 12)

    // Progress arc
    let fgPath = Path { p in
        p.addArc(center: center, radius: radius, startAngle: startAngle, endAngle: progressAngle, clockwise: false)
    }
    context.stroke(fgPath, with: .color(.accentColor), style: StrokeStyle(lineWidth: 12, lineCap: .round))
}
```

### Scatter Plot

```swift
Canvas { context, size in
    for point in normalised(dataPoints, in: size) {
        let rect = CGRect(x: point.x - 4, y: point.y - 4, width: 8, height: 8)
        context.fill(Path(ellipseIn: rect), with: .color(point.category.color))
    }
}
```

---

## TimelineView Animation

Animate Canvas content with `TimelineView`:

```swift
TimelineView(.animation) { timeline in
    let elapsed = timeline.date.timeIntervalSince(startDate)
    Canvas { context, size in
        let phase = elapsed.truncatingRemainder(dividingBy: 2.0) / 2.0
        // Use `phase` (0...1) to drive animation
        let offset = sin(phase * .pi * 2) * 20
        context.translateBy(x: 0, y: offset)
        // ... draw content
    }
}
```

### Particle-Like Effects

```swift
TimelineView(.animation) { timeline in
    Canvas { context, size in
        for particle in particles {
            let age = timeline.date.timeIntervalSince(particle.birthDate)
            guard age < particle.lifetime else { continue }
            let progress = age / particle.lifetime
            var ctx = context
            ctx.opacity = 1 - progress
            let pos = particle.position(at: progress)
            ctx.fill(
                Path(ellipseIn: CGRect(x: pos.x - 3, y: pos.y - 3, width: 6, height: 6)),
                with: .color(particle.color)
            )
        }
    }
}
```

---

## Performance Guidelines

1. **Minimise redraws.** Canvas redraws its entire content on every state change. Extract static elements into a separate Canvas or use `drawLayer` for isolation.
2. **Cache resolved images and text.** Call `context.resolve()` once and reuse the result within a single draw pass.
3. **Use `rendersAsynchronously: true`** for >500 draw operations.
4. **Prefer `Path` over `context.stroke` with ad-hoc shapes.** Pre-built paths are faster.
5. **Profile with Instruments → SwiftUI.** Look for "Canvas draw" time exceeding 8ms.
6. **Limit Canvas size.** A full-screen Canvas on Pro Max is 2796x1290 pixels. If you only need a 300pt widget, constrain the frame.

---

## When to Upgrade from Canvas

| Signal | Next Layer |
|---|---|
| Per-pixel effects needed (blur, distortion) | Metal Shaders |
| >200 independently moving objects | SpriteKit |
| Sub-frame timing precision | Core Animation |
| 3D content | RealityKit |
