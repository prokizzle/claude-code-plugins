# Metal Shaders for SwiftUI

Metal shader integration via SwiftUI view modifiers. iOS 17+ provides `layerEffect`, `colorEffect`, and `distortionEffect` — no MTKView or render pipeline boilerplate needed.

---

## Setup

### Xcode Configuration

1. Create a `.metal` file in the project (e.g., `Shaders.metal`)
2. Xcode compiles it into the default Metal library automatically
3. Access shaders from SwiftUI via `ShaderLibrary`

### Metal File Structure

```metal
#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

// Each function becomes available as ShaderLibrary.<functionName>
```

---

## Shader Types

### colorEffect — Per-Pixel Color Transform

Reads the current pixel color and returns a new color. No access to neighbouring pixels.

```metal
[[stitchable]] half4 posterize(
    float2 position,
    half4 color,
    float levels
) {
    half l = round(levels);
    color.rgb = round(color.rgb * l) / l;
    return color;
}
```

```swift
someView
    .colorEffect(ShaderLibrary.posterize(.float(4.0)))
```

**Use for:** color grading, vignette, tinting, saturation adjustment, posterisation.

### distortionEffect — Per-Pixel Position Offset

Returns a new sample position for each pixel. The GPU reads from the offset position.

```metal
[[stitchable]] float2 ripple(
    float2 position,
    float2 origin,
    float time,
    float intensity,
    float frequency,
    float decay
) {
    float distance = length(position - origin);
    float delay = distance / 800.0;
    float elapsed = max(0.0, time - delay);
    float amplitude = intensity * sin(elapsed * frequency) * exp(-elapsed * decay);
    float2 direction = normalize(position - origin);
    return position + direction * amplitude;
}
```

```swift
someView
    .distortionEffect(
        ShaderLibrary.ripple(
            .float2(tapOrigin),
            .float(elapsedTime),
            .float(12.0),   // intensity
            .float(15.0),   // frequency
            .float(8.0)     // decay
        ),
        maxSampleOffset: CGSize(width: 12, height: 12)
    )
```

**Use for:** ripples, waves, barrel distortion, page curl, heat shimmer.

### layerEffect — Full Layer Access

Reads any pixel from the source layer via `SwiftUI::Layer`. Most powerful, most expensive.

```metal
[[stitchable]] half4 chromaticAberration(
    float2 position,
    SwiftUI::Layer layer,
    float intensity
) {
    float2 offset = float2(intensity, 0.0);
    half4 r = layer.sample(position - offset);
    half4 g = layer.sample(position);
    half4 b = layer.sample(position + offset);
    return half4(r.r, g.g, b.b, (r.a + g.a + b.a) / 3.0);
}
```

```swift
someView
    .layerEffect(
        ShaderLibrary.chromaticAberration(.float(3.0)),
        maxSampleOffset: CGSize(width: 4, height: 0)
    )
```

**Use for:** blur, chromatic aberration, pixelation, frosted glass, noise overlay.

---

## Common Shader Examples

### Vignette (colorEffect)

```metal
[[stitchable]] half4 vignette(
    float2 position,
    half4 color,
    float2 size,
    float intensity
) {
    float2 uv = position / size;
    float dist = distance(uv, float2(0.5, 0.5));
    float vignette = smoothstep(0.5, 0.2, dist * intensity);
    color.rgb *= vignette;
    return color;
}
```

### Noise Grain (colorEffect)

```metal
[[stitchable]] half4 filmGrain(
    float2 position,
    half4 color,
    float time,
    float intensity
) {
    float noise = fract(sin(dot(position + time, float2(12.9898, 78.233))) * 43758.5453);
    color.rgb += (noise - 0.5) * intensity;
    return color;
}
```

### Wave Distortion (distortionEffect)

```metal
[[stitchable]] float2 wave(
    float2 position,
    float time,
    float amplitude,
    float frequency
) {
    float offset = sin(position.y * frequency + time) * amplitude;
    return float2(position.x + offset, position.y);
}
```

---

## maxSampleOffset

`maxSampleOffset` tells SwiftUI how far a distortion or layer effect can read from the original position. It defines the rendering margin.

| Value | Use Case |
|---|---|
| `CGSize(width: 0, height: 0)` | Color effects (no offset needed) |
| `CGSize(width: 4, height: 4)` | Subtle chromatic aberration |
| `CGSize(width: 12, height: 12)` | Ripple, wave effects |
| `CGSize(width: 50, height: 50)` | Heavy distortion — **expensive** |

**Rule of thumb:** Use the smallest offset that avoids visual clipping. Larger offsets increase GPU memory and fill rate cost.

---

## Animation Integration

### TimelineView + Metal Shader

```swift
TimelineView(.animation) { timeline in
    let elapsed = timeline.date.timeIntervalSince(startDate)
    contentView
        .distortionEffect(
            ShaderLibrary.ripple(
                .float2(origin),
                .float(elapsed),
                .float(12.0),
                .float(15.0),
                .float(8.0)
            ),
            maxSampleOffset: CGSize(width: 12, height: 12)
        )
}
```

### Gesture-Driven Shaders

```swift
@State private var tapOrigin: CGPoint = .zero
@State private var animationStart: Date? = nil

someView
    .onTapGesture { location in
        tapOrigin = location
        animationStart = .now
    }
```

---

## Profiling

### Metal GPU Frame Debugger

1. Product → Profile → select GPU tool
2. Capture a frame during the shader effect
3. Inspect per-shader execution time
4. Look for: fragment time > 4ms, excessive fill rate, large maxSampleOffset

### Warning Signs

| Symptom | Cause | Fix |
|---|---|---|
| Dropped frames on older devices | Shader too complex for GPU | Simplify math, reduce maxSampleOffset |
| White flash on first render | Shader compilation at runtime | Pre-warm with invisible view on launch |
| Battery drain | Continuous animation with no idle | Stop TimelineView when off-screen |

---

## When to Use Metal vs Canvas

| Factor | Use Canvas | Use Metal |
|---|---|---|
| Drawing shapes, paths, text | Yes | No |
| Data visualisation | Yes | No |
| Per-pixel color transforms | No | colorEffect |
| Distortion / warping | No | distortionEffect |
| Blur / neighbour sampling | No | layerEffect |
| Interactive sketching | Yes | No |
| Ambient background effects | Maybe (mesh gradient) | Yes (procedural) |

If the effect can be described as "change the color of each pixel" or "move each pixel" — use Metal. If the effect can be described as "draw shapes on a surface" — use Canvas.
