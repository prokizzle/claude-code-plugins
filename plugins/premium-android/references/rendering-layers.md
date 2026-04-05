# Rendering Layers Decision Tree

Choose the right rendering technology for each screen or component. Most apps use one or two layers — resist adding complexity without clear benefit.

---

## Layer Comparison

| Layer | Use When | Android API |
|---|---|---|
| **Compose Canvas** | Custom drawings, data viz, interactive sketching | `Canvas` composable with `DrawScope` |
| **Custom drawing modifiers** | Background effects, overlays on composables | `Modifier.drawBehind`, `Modifier.drawWithContent` |
| **RenderEffect** | Blur, color filter, shader effects on a composable tree | `RenderEffect` on `graphicsLayer` (API 31+) |
| **AGSL shaders** | Pixel-level effects (ripple, distortion, procedural) | `RuntimeShader` with AGSL (API 33+) |
| **Custom View** | Legacy complex drawing, existing Canvas-based code | `AndroidView` wrapping `View.onDraw()` |

---

## Decision Tree

```
Does the effect operate per-pixel (ripple, blur, color grade)?
  YES, API 33+ available → AGSL RuntimeShader via RenderEffect
  YES, API 31+ → RenderEffect with BlurEffect / ColorFilterEffect
  NO  ↓

Is this a background or overlay effect on an existing composable?
  YES → Modifier.drawBehind or Modifier.drawWithContent
  NO  ↓

Is there existing View-based drawing code or a View library?
  YES → AndroidView wrapping the View
  NO  ↓

Default → Compose Canvas (DrawScope)
```

---

## "Custom Core, System Chrome" Architecture

The foundational pattern for graphics-rich apps: Material 3 Scaffold wraps custom content.

### Principle

```
┌──────────────────────────────────┐
│  System Chrome (Material 3)       │  ← TopAppBar, NavigationBar, FAB
│  ┌────────────────────────────┐  │
│  │                            │  │
│  │   Custom Rendering         │  │  ← Canvas, RenderEffect, AGSL
│  │   (content area)           │  │
│  │                            │  │
│  └────────────────────────────┘  │
│  System Navigation Bar           │  ← NavigationBar (system-managed)
└──────────────────────────────────┘
```

### Rules

1. **Never replace Scaffold's TopAppBar** with a fully custom nav shell. Use `TopAppBar` with custom `colors` and `actions` for chrome.
2. **Never replace NavigationBar** with a custom tab bar unless the product category demands it (e.g., media player with playback controls in the bottom area).
3. **Material 3 on chrome, bespoke graphics in content.** Material You dynamic color applies to bars automatically. Do not fight it.
4. **Shared element transitions bridge the gap.** Animate between LazyColumn rows and full-screen custom views using `sharedElement` modifier (Compose 1.7+).
5. **Overlay for custom transitions.** Use `Box` with `zIndex` or `.drawWithContent` to layer effects on top of system transitions rather than replacing them.

### Embedding Custom Renderers

#### Canvas in Scaffold Content
```kotlin
Scaffold(
    topBar = { TopAppBar(title = { Text("Visualisation") }) }
) { padding ->
    val transition = rememberInfiniteTransition(label = "anim")
    val elapsed by transition.animateFloat(
        initialValue = 0f, targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2000, easing = LinearEasing)),
        label = "elapsed"
    )
    Canvas(
        modifier = Modifier
            .fillMaxSize()
            .padding(padding)
    ) {
        // Custom drawing with elapsed driving animation
    }
}
```

#### RenderEffect on a Composable (API 31+)
```kotlin
Box(
    modifier = Modifier
        .graphicsLayer {
            renderEffect = BlurEffect(radiusX = 16f, radiusY = 16f)
        }
) {
    // Content is blurred
}
```

#### AGSL Shader Effect (API 33+)
```kotlin
val shader = remember {
    RuntimeShader(RIPPLE_AGSL_SOURCE)
}
Box(
    modifier = Modifier
        .graphicsLayer {
            renderEffect = ShaderEffect(shader)
        }
)
```

#### AndroidView for Legacy Custom View
```kotlin
AndroidView(
    factory = { context ->
        MyCustomCanvasView(context).apply {
            // configure view
        }
    },
    update = { view ->
        view.updateData(newData)
    }
)
```

---

## Animated Backgrounds

Dynamic color surfaces using Compose Canvas:

```kotlin
val transition = rememberInfiniteTransition(label = "bg")
val offset by transition.animateFloat(
    initialValue = 0f,
    targetValue = 360f,
    animationSpec = infiniteRepeatable(
        tween(20_000, easing = LinearEasing)
    ),
    label = "offset"
)

Canvas(modifier = Modifier.fillMaxSize()) {
    val brush = Brush.sweepGradient(
        colors = listOf(Color(0xFF6200EE), Color(0xFF03DAC6), Color(0xFF6200EE)),
        center = Offset(size.width / 2, size.height / 2)
    )
    rotate(offset) {
        drawRect(brush = brush)
    }
}
```

Keep animation subtle — 15-30 second cycles. Use `LocalReducedMotion` to respect system accessibility settings.

---

## Combining Layers

A single screen can combine at most two rendering layers. More than two signals over-engineering.

| Combination | Example |
|---|---|
| Canvas + RenderEffect | Data viz with blur-on-scroll effect |
| Canvas + AGSL shader | Custom gauge with ripple-on-tap (API 33+) |
| Canvas + drawing modifier | Chart with pulsing background overlay |

### Compositing Pattern

```kotlin
Box(modifier = Modifier.fillMaxSize()) {
    // Layer 1: ambient background
    AnimatedGradientCanvas(modifier = Modifier.fillMaxSize())

    // Layer 2: primary content
    Canvas(modifier = Modifier.fillMaxSize()) { /* data viz */ }

    // Layer 3: system chrome (automatic via Scaffold)
    Scaffold { /* content slot */ }
}
```

---

## Performance Baselines

| Layer | Target | Warning Sign |
|---|---|---|
| Compose Canvas | < 8ms per frame | Allocations inside DrawScope |
| Modifier.drawBehind | < 2ms overhead | Recomposing draw modifier too often |
| RenderEffect | < 4ms per pass | Blur radius > 25dp |
| AGSL shader | < 4ms per pass | Complex loops in shader source |
| AndroidView | < 16ms per frame | Blocking main thread in onDraw |

Profile with Android Studio Profiler → GPU rendering. Fix the slowest layer first.
