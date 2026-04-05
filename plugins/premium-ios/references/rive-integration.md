# Rive Integration

Rive is an interactive animation platform with a state-machine runtime. Use Rive when animations respond to app state in real time. Keep Lottie (OmniLottie) for pre-designed playback-only sequences.

---

## Rive vs Lottie Decision

| Factor | Rive | Lottie (OmniLottie) |
|---|---|---|
| **Interactivity** | State machines, triggers, data binding | Timeline play/pause/seek |
| **File size** | ~90% smaller (binary .riv format) | JSON-based, larger |
| **Designer tool** | Rive editor (rive.app) | After Effects + Bodymovin |
| **Runtime** | `RiveRuntime` (SPM) | `lottie-ios` (SPM) |
| **State-driven** | Native — inputs bound to app state | Manual — set progress by frame |
| **Best for** | Buttons, toggles, loaders, character reactions, onboarding interactions | Splash screens, empty states, decorative sequences |
| **3D-like effects** | Bones, mesh deformation, constraints | None |

### When to Migrate from OmniLottie

Consider Rive when:
- Animation has more than 2 interactive states
- Designer needs to iterate without After Effects round-trips
- File size budget is tight (onboarding with many animations)
- Animation reacts to real-time data (progress, health metrics)

Keep OmniLottie when:
- Existing Lottie library is already large and working
- Animations are fire-and-forget sequences
- Designer workflow is entrenched in After Effects

---

## SPM Setup

Add `RiveRuntime` to the project:

```swift
// Package.swift or Xcode SPM UI
.package(url: "https://github.com/rive-app/rive-ios", from: "6.0.0")

// Target dependency
.product(name: "RiveRuntime", package: "rive-ios")
```

Add `.riv` files to the Xcode project as bundle resources.

---

## Basic Usage

### RiveViewModel in SwiftUI

```swift
import RiveRuntime

struct AnimatedBadge: View {
    let viewModel = RiveViewModel(fileName: "badge_animation")

    var body: some View {
        viewModel.view()
            .frame(width: 120, height: 120)
    }
}
```

### Playing Animations

```swift
// Play a specific animation by name
viewModel.play(animationName: "idle")

// Trigger a one-shot animation
viewModel.play(animationName: "celebrate", loop: .oneShot)
```

---

## State Machine Binding

Rive state machines expose inputs (boolean, number, trigger) that map to app state.

### Boolean Input → @Binding

```swift
struct ToggleAnimation: View {
    @Binding var isActive: Bool
    let viewModel = RiveViewModel(fileName: "toggle", stateMachineName: "switch")

    var body: some View {
        viewModel.view()
            .frame(width: 60, height: 34)
            .onChange(of: isActive) { _, newValue in
                viewModel.setInput("isOn", value: newValue)
            }
    }
}
```

### Number Input → Real-Time Data

```swift
struct ProgressRing: View {
    let progress: Double // 0...1
    let viewModel = RiveViewModel(fileName: "progress_ring", stateMachineName: "progress")

    var body: some View {
        viewModel.view()
            .frame(width: 200, height: 200)
            .onChange(of: progress) { _, newValue in
                viewModel.setInput("progress", value: newValue)
            }
    }
}
```

### Trigger Input → One-Shot Events

```swift
// Fire a trigger when a purchase completes
viewModel.triggerInput("celebrate")
```

---

## Data Binding for Real-Time Updates

For animations that continuously reflect changing data (fitness rings, live dashboards):

```swift
struct HeartRateDisplay: View {
    let heartRate: Int
    let viewModel = RiveViewModel(fileName: "heart_monitor", stateMachineName: "monitor")

    var body: some View {
        viewModel.view()
            .frame(height: 80)
            .onChange(of: heartRate) { _, bpm in
                viewModel.setInput("bpm", value: Double(bpm))
                if bpm > 140 {
                    viewModel.setInput("isElevated", value: true)
                } else {
                    viewModel.setInput("isElevated", value: false)
                }
            }
    }
}
```

---

## File Organisation

```
Resources/
├── Animations/
│   ├── Rive/
│   │   ├── onboarding_hero.riv
│   │   ├── toggle_switch.riv
│   │   └── progress_ring.riv
│   └── Lottie/            ← existing OmniLottie files
│       ├── splash.json
│       └── empty_state.json
```

Keep Rive and Lottie files in separate subdirectories. Both can coexist in the same project.

---

## Performance Notes

1. **File size:** A typical Rive file is 10-50 KB. Equivalent Lottie JSON would be 100-500 KB.
2. **Memory:** RiveViewModel loads the file into GPU-backed textures. Deallocate when off-screen.
3. **CPU:** State machine evaluation is lightweight (<1ms per frame). Drawing cost depends on complexity.
4. **Multiple instances:** Each RiveViewModel maintains its own state. Reuse the same `.riv` file across views — the runtime shares the binary data.
5. **Reduced motion:** Check `UIAccessibility.isReduceMotionEnabled` and either pause the animation or show a static frame:

```swift
if UIAccessibility.isReduceMotionEnabled {
    viewModel.pause()
}
```

---

## Integration with Premium-iOS Create Flow

In the `create` flow, Rive supplements (does not replace) the existing OmniLottie workflow:

1. **Step 4 (Animation Creation):** For interactive animations (toggles, progress, onboarding interactions), use Rive. For designed sequences (celebration, loading), continue with OmniLottie.
2. **Step 6 (Illustrations):** Rive can animate illustrations with bone/mesh deformation — useful for character reactions in children's or education apps.
3. **Asset Pipeline:** `.riv` files go through the same asset catalog or bundle resource path as other binary assets.
