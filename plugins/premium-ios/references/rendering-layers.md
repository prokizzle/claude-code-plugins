# Rendering Layers Decision Tree

Choose the right rendering technology for each screen or component. Most apps use one or two layers — resist adding complexity without clear benefit.

---

## Layer Comparison

| Layer | Use When | Performance | Complexity | iOS Min |
|---|---|---|---|---|
| **SwiftUI Canvas** | Custom drawings, data viz, interactive sketching | 60fps moderate draw calls | Low | 15.0 |
| **Core Animation** | Precise timing, grouped animations, custom layer effects | 60fps GPU compositing | Medium | 2.0 |
| **SpriteKit** | Game-like UIs, particle systems, many moving sprites | 60fps scene-optimised | Medium | 7.0 |
| **Metal Shaders** | Pixel-level effects, ripples, distortion, procedural textures | 120fps GPU-native | High | 17.0 |
| **RealityKit** | 3D content, AR scenes, spatial computing | Variable, GPU-heavy | High | 13.0 |

---

## Decision Tree

```
Is the content 3D or AR?
  YES → RealityKit
  NO  ↓

Does the effect operate per-pixel (ripple, blur, color grade)?
  YES → Metal Shaders (layerEffect / colorEffect / distortionEffect)
  NO  ↓

Are there many independently moving objects (>20 sprites, particles)?
  YES → SpriteKit (SKView embedded in SwiftUI via SpriteView)
  NO  ↓

Does timing need sub-frame precision or complex layer grouping?
  YES → Core Animation (CALayer tree, CAAnimationGroup)
  NO  ↓

Default → SwiftUI Canvas
```

---

## "Custom Core, System Chrome" Architecture

The foundational pattern for graphics-rich apps: system navigation wraps custom content.

### Principle

```
┌─────────────────────────────┐
│  System Chrome (Liquid Glass)│  ← NavigationStack, TabView, toolbar
│  ┌───────────────────────┐  │
│  │                       │  │
│  │   Custom Rendering    │  │  ← Canvas, Metal, SpriteKit
│  │   (content area)      │  │
│  │                       │  │
│  └───────────────────────┘  │
│  System Tab Bar             │  ← TabView (system-managed)
└─────────────────────────────┘
```

### Rules

1. **Never replace NavigationStack** with a custom navigation shell. Use `.toolbar {}` and `.navigationTitle()` for chrome.
2. **Never replace TabView** with a custom tab bar unless the product category demands it (e.g., media player with playback controls in tab area).
3. **Liquid Glass on chrome, bespoke graphics in content.** iOS 26 applies Liquid Glass to toolbars and tab bars automatically. Do not fight it.
4. **matchedGeometryEffect bridges the gap.** Animate between system list rows and full-screen custom views using matched geometry IDs.
5. **Overlay for custom transitions.** Use `.overlay {}` to layer effects on top of system transitions rather than replacing them.

### Embedding Custom Renderers

#### Canvas in NavigationStack
```swift
NavigationStack {
    TimelineView(.animation) { timeline in
        Canvas { context, size in
            // Custom drawing code
        }
    }
    .navigationTitle("Visualisation")
}
```

#### SpriteKit in SwiftUI
```swift
struct GameUIView: View {
    var body: some View {
        SpriteView(scene: makeScene(), options: [.allowsTransparency])
            .ignoresSafeArea()
    }
}
```

#### Metal Shader on a View
```swift
someView
    .layerEffect(
        ShaderLibrary.ripple(.float2(origin), .float(elapsed), .float(intensity)),
        maxSampleOffset: CGSize(width: 12, height: 12)
    )
```

---

## Mesh Gradients (iOS 18+)

Dynamic color surfaces for ambient backgrounds:

```swift
MeshGradient(
    width: 3, height: 3,
    points: [
        .init(0, 0), .init(0.5, 0), .init(1, 0),
        .init(0, 0.5), .init(0.5, 0.5), .init(1, 0.5),
        .init(0, 1), .init(0.5, 1), .init(1, 1)
    ],
    colors: [
        .blue, .purple, .indigo,
        .cyan, .mint, .teal,
        .green, .yellow, .orange
    ]
)
.ignoresSafeArea()
```

Combine with `TimelineView` to animate control points for slow-moving gradient surfaces. Keep animation subtle — 10-30 second cycles.

---

## Combining Layers

A single screen can combine at most two rendering layers. More than two signals over-engineering.

| Combination | Example |
|---|---|
| Canvas + Metal shader | Data viz with ripple-on-tap effect |
| SpriteKit + Metal shader | Particle system with color grading |
| Canvas + Core Animation | Custom drawing with precise spring animations on controls |

### Compositing Pattern

```swift
ZStack {
    // Layer 1: ambient background
    MeshGradient(/* ... */)

    // Layer 2: primary content
    Canvas { context, size in /* ... */ }

    // Layer 3: system chrome (automatic via NavigationStack)
}
```

---

## Performance Baselines

| Layer | Target | Warning Sign |
|---|---|---|
| Canvas | < 8ms per draw call | Dropped frames on older devices |
| Core Animation | < 16ms commit | Layer tree > 100 nodes |
| SpriteKit | < 16ms per frame | > 200 nodes in scene |
| Metal | < 4ms per pass | maxSampleOffset too large |
| MeshGradient | < 2ms per frame | > 25 control points |

Profile with Instruments → Core Animation / GPU tools. Fix the slowest layer first.
