# Graphics-Rich App Creation

Router for building graphics-rich Android apps. Detects the app category, selects appropriate rendering layers, and loads specialised references for each technology.

This reference follows the "custom core, system chrome" architecture: Material 3 Scaffold (TopAppBar, NavigationBar, BottomSheet) wraps custom rendering content. Material 3 theming adorns the chrome; bespoke graphics fill the content areas.

---

## Step 1: Detect App Category

Classify the project:

| Category | Indicators | Primary Rendering |
|---|---|---|
| **Fitness / Health** | Progress rings, workout animations, body maps | Canvas + AGSL shaders |
| **Children's / Education** | Illustrated characters, interactive scenes, rewards | Compose Canvas + Rive |
| **Creative Tool** | Drawing, photo editing, design canvas | Canvas + RenderEffect |
| **Luxury Brand** | Immersive product showcase, editorial photography | RenderEffect + custom modifiers |
| **Media / Streaming** | Video overlays, visualisers, progress art | AGSL shaders + Canvas |
| **Game-Like UI** | Particle systems, sprite-like motion, physics-driven UI | Canvas + custom View |

Record a decision note: `"Graphics category: [category] — [reasoning]"`.

---

## Step 2: Rendering Layer Decision

Load `references/rendering-layers.md`. Walk the decision tree to choose one or two primary rendering layers.

Present the recommendation:
```
Rendering stack:
  Primary:   Compose Canvas — data visualisation, custom gauges
  Secondary: AGSL shaders — ripple transitions, color treatments (API 33+)
  Rejected:  Custom View — no legacy drawing needs detected
```

---

## Step 3: Canvas Patterns (if Canvas selected)

Load `references/canvas-patterns.md` for:
- DrawScope API (drawLine, drawCircle, drawPath, drawImage, drawText)
- Interactive drawing with pointerInput + Canvas
- Data visualisation patterns
- Performance: remember paths, avoid allocations in DrawScope

---

## Step 4: AGSL Shaders (if shader effects needed, API 33+)

Use `RuntimeShader` with AGSL (Android Graphics Shading Language) for pixel-level effects:
- Ripple / distortion effects via `graphicsLayer { renderEffect = ... }`
- Color grading with `BlurMaskFilter` or `ColorFilter`
- RenderEffect pipeline for blur + shader combinations
- Profile with Android GPU Inspector

---

## Step 5: Interactive Animations (if animation-heavy)

Load `references/rive-integration.md`. Compare with Lottie Compose:

| Factor | Rive | Lottie Compose |
|---|---|---|
| **Interactivity** | State machines, data binding | Timeline playback only |
| **File size** | ~90% smaller | Larger JSON |
| **Designer handoff** | Rive editor | After Effects + Bodymovin |
| **Best for** | Interactive, state-driven | Designed sequences, illustrations |

Use Rive when animations respond to app state. Keep Lottie for pre-designed sequences (onboarding, empty states).

---

## Step 6: Asset Pipeline

Load `references/asset-pipeline.md` for:
- Figma → VectorDrawable (SVG import via Android Studio)
- Density variants or single vector drawable
- Play Asset Delivery for large asset packs
- Coil for network-hosted images with caching

---

## Step 7: Illustration Workflow (if 100+ designer assets)

Load `references/illustration-workflow.md` for:
- Drawable resource organisation by feature
- Asset delivery decision tree (bundle vs fast-follow vs on-demand)
- Memory management with Coil (disk cache, memory cache, bitmap pooling)
- Background prefetch with WorkManager

---

## Step 8: Integration with System Chrome

Custom rendering composes with Material 3 Scaffold, not against it:

### Scaffold + Custom Content
```kotlin
Scaffold(
    topBar = { TopAppBar(title = { Text("Dashboard") }) },
    bottomBar = { NavigationBar { /* tabs */ } }
) { padding ->
    CanvasVisualisationContent(
        modifier = Modifier.padding(padding)  // custom rendering fills content
    )
}
```

### NavigationBar + Bespoke Tabs
Each destination can use a different rendering layer. The NavigationBar remains system-managed (Material 3 themed); only the content area is custom.

### BottomSheet and Dialogs
System `ModalBottomSheet` / `AlertDialog` for modal flows. Custom rendering inside the presented composable, not replacing the presentation mechanism.

### Shared Element Transitions (API 21+, Compose 1.7+)
Bridge system and custom layers with `sharedElement` / `sharedBounds`:
- Thumbnail in a LazyColumn → full-screen Canvas composable
- Card in a grid → shader-effect detail view

### Animated Content Backgrounds
`Canvas` composable for dynamic color surfaces behind content:
- Ambient backgrounds that respond to scroll position
- Header gradients keyed to Material 3 color tokens
- Combine with `rememberInfiniteTransition` for slow-moving animated gradients
