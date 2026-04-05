# Graphics-Rich App Creation

Router for building graphics-rich iOS apps. Detects the app category, selects appropriate rendering layers, and loads specialised references for each technology.

This reference follows the "custom core, system chrome" architecture: system navigation (NavigationStack, TabView, sheets) wraps custom rendering content. Liquid Glass adorns the chrome; bespoke graphics fill the content areas.

---

## Step 1: Detect App Category

Use thinking-graph to classify the project:

| Category | Indicators | Primary Rendering |
|---|---|---|
| **Fitness / Health** | Heart-rate rings, workout animations, body maps | Canvas + Metal shaders |
| **Children's / Education** | Illustrated characters, interactive scenes, rewards | SpriteKit + Rive |
| **Creative Tool** | Drawing, photo editing, design canvas | Canvas + Metal shaders |
| **Luxury Brand** | Immersive product showcase, editorial photography | Metal shaders + Core Animation |
| **Media / Streaming** | Video overlays, visualisers, progress art | Metal shaders + Canvas |
| **Game-Like UI** | Particle systems, sprite sheets, physics-driven UI | SpriteKit + Metal |

Record a `decision` node: `"Graphics category: [category] — [reasoning]"`.

---

## Step 2: Rendering Layer Decision

Load `references/rendering-layers.md`. Walk the decision tree to choose one or two primary rendering layers.

Present the recommendation:
```
Rendering stack:
  Primary:   SwiftUI Canvas — data visualisation, custom gauges
  Secondary: Metal shaders — ripple transitions, color treatments
  Rejected:  SpriteKit — no sprite/particle needs detected
```

---

## Step 3: Canvas Patterns (if Canvas selected)

Load `references/canvas-patterns.md` for:
- GraphicsContext drawing API
- Interactive drawing with gestures
- Data visualisation patterns
- TimelineView animation integration

---

## Step 4: Metal Shaders (if Metal selected)

Load `references/metal-shaders.md` for:
- ShaderLibrary setup and .metal file conventions
- layerEffect / colorEffect / distortionEffect modifiers
- Performance tuning with maxSampleOffset
- GPU profiling workflow

---

## Step 5: Interactive Animations (if animation-heavy)

Load `references/rive-integration.md`. Compare with existing OmniLottie workflow from `references/omnilottie.md`:

| Factor | Rive | Lottie (OmniLottie) |
|---|---|---|
| **Interactivity** | State machines, data binding | Timeline playback only |
| **File size** | ~90% smaller | Larger JSON |
| **Designer handoff** | Rive editor | After Effects + Bodymovin |
| **Best for** | Interactive, state-driven | Designed sequences, illustrations |

Use Rive when animations respond to app state. Keep OmniLottie for pre-designed sequences (onboarding, empty states).

---

## Step 6: Asset Pipeline

Load `references/asset-pipeline.md` for:
- Figma export strategy (SVG, PDF, PNG)
- Asset catalog organisation and atlas grouping
- On-Demand Resources for 50-500 assets
- CDN delivery for 500+ assets

---

## Step 7: Illustration Workflow (if 100+ designer assets)

Load `references/illustration-workflow.md` for:
- Asset organisation by scene, not file type
- Appearance mode variants (light/dark)
- Memory management and image cache sizing
- Parallax layering techniques
- OTA update workflow without app releases

---

## Step 8: Integration with System Chrome

Custom rendering composes with system navigation, not against it:

### NavigationStack + Custom Content
```swift
NavigationStack {
    CanvasVisualisationView()        // custom rendering fills content
        .navigationTitle("Dashboard")
        .toolbarTitleDisplayMode(.large)
}
```

### TabView + Bespoke Tabs
Each tab can use a different rendering layer. The tab bar remains system-managed (Liquid Glass on iOS 26); only the content area is custom.

### Sheets and Presentations
System `.sheet` / `.fullScreenCover` for modal flows. Custom rendering inside the presented view, not replacing the presentation mechanism.

### matchedGeometryEffect for Transitions
Bridge system and custom layers with `matchedGeometryEffect`:
- Thumbnail in a system List → full-screen Canvas view
- Card in a Grid → Metal shader detail view

### Mesh Gradients (iOS 18+)
`MeshGradient` for dynamic color surfaces behind content:
- Ambient backgrounds that respond to scroll position
- Header gradients keyed to design tokens
- Combine with `TimelineView` for slow-moving animated gradients
