# Rive Integration

Rive is an interactive animation platform with a state-machine runtime. Use Rive when animations respond to app state in real time. Keep Lottie Compose for pre-designed playback-only sequences.

---

## Rive vs Lottie Decision

| Factor | Rive | Lottie Compose |
|---|---|---|
| **Interactivity** | State machines, triggers, data binding | Timeline play/pause/seek |
| **File size** | ~90% smaller (binary .riv format) | JSON-based, larger |
| **Designer tool** | Rive editor (rive.app) | After Effects + Bodymovin |
| **Runtime** | `app.rive:rive-android` (Gradle) | `com.airbnb.android:lottie-compose` |
| **State-driven** | Native — inputs bound to app state | Manual — set progress by frame |
| **Best for** | Buttons, toggles, loaders, character reactions, onboarding interactions | Splash screens, empty states, decorative sequences |
| **Mesh deformation** | Bones, mesh deform, constraints | None |

### When to Choose Rive

Use Rive when:
- Animation has more than 2 interactive states
- Designer needs to iterate without After Effects round-trips
- File size budget is tight (onboarding with many animations)
- Animation reacts to real-time data (progress, health metrics)

Keep Lottie when:
- Existing Lottie library is already large and working
- Animations are fire-and-forget sequences
- Designer workflow is entrenched in After Effects

---

## Gradle Setup

```kotlin
// app/build.gradle.kts
dependencies {
    implementation("app.rive:rive-android:9.6.0")
    // Required for lifecycle handling
    implementation("androidx.startup:startup-runtime:1.1.1")
}
```

Add `.riv` files to `src/main/res/raw/` so they are accessible as raw resources.

---

## RiveAnimationView in XML

```xml
<app.rive.runtime.kotlin.RiveAnimationView
    android:id="@+id/rive_view"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    app:riveResource="@raw/badge_animation"
    app:riveAutoplay="true" />
```

Access state machine inputs from a Fragment or Activity:

```kotlin
val riveView = binding.riveView
riveView.play(animationName = "idle")
riveView.fireState("switch", "toggle")
riveView.setNumberState("progress", "value", 0.75f)
```

---

## Compose Wrapper

Rive does not ship an official Compose composable. Wrap `RiveAnimationView` with `AndroidView`:

```kotlin
@Composable
fun RiveAnimation(
    resId: Int,
    stateMachineName: String? = null,
    modifier: Modifier = Modifier,
    onInit: (RiveAnimationView) -> Unit = {}
) {
    AndroidView(
        factory = { context ->
            RiveAnimationView(context).also { view ->
                view.setRiveResource(
                    resId = resId,
                    stateMachineName = stateMachineName,
                    autoplay = true
                )
                onInit(view)
            }
        },
        modifier = modifier
    )
}
```

Usage:

```kotlin
@Composable
fun AnimatedBadge() {
    RiveAnimation(
        resId = R.raw.badge_animation,
        modifier = Modifier.size(120.dp)
    )
}
```

---

## State Machine Input Binding

Rive state machines expose inputs (boolean, number, trigger) that map to app state.

### Boolean Input

```kotlin
@Composable
fun ToggleAnimation(isActive: Boolean) {
    var riveView by remember { mutableStateOf<RiveAnimationView?>(null) }

    RiveAnimation(
        resId = R.raw.toggle_switch,
        stateMachineName = "switch",
        modifier = Modifier.size(60.dp, 34.dp),
        onInit = { riveView = it }
    )

    LaunchedEffect(isActive) {
        riveView?.setBooleanState("switch", "isOn", isActive)
    }
}
```

### Number Input → Real-Time Data

```kotlin
@Composable
fun ProgressRing(progress: Float) {  // 0f..1f
    var riveView by remember { mutableStateOf<RiveAnimationView?>(null) }

    RiveAnimation(
        resId = R.raw.progress_ring,
        stateMachineName = "progress",
        modifier = Modifier.size(200.dp),
        onInit = { riveView = it }
    )

    LaunchedEffect(progress) {
        riveView?.setNumberState("progress", "value", progress)
    }
}
```

### Trigger Input → One-Shot Events

```kotlin
// Fire a trigger when a purchase completes
riveView?.fireState("celebrate", "trigger")
```

---

## Data Binding for Real-Time Updates

For animations that continuously reflect changing data (fitness rings, live dashboards):

```kotlin
@Composable
fun HeartRateDisplay(heartRate: Int) {
    var riveView by remember { mutableStateOf<RiveAnimationView?>(null) }

    RiveAnimation(
        resId = R.raw.heart_monitor,
        stateMachineName = "monitor",
        modifier = Modifier.fillMaxWidth().height(80.dp),
        onInit = { riveView = it }
    )

    LaunchedEffect(heartRate) {
        riveView?.setNumberState("monitor", "bpm", heartRate.toFloat())
        riveView?.setBooleanState("monitor", "isElevated", heartRate > 140)
    }
}
```

---

## Comparison with Lottie Compose

```kotlin
// Lottie Compose — playback only
val composition by rememberLottieComposition(
    LottieCompositionSpec.RawRes(R.raw.empty_state)
)
LottieAnimation(
    composition = composition,
    iterations = LottieConstants.IterateForever,
    modifier = Modifier.size(200.dp)
)

// Rive — state-driven
RiveAnimation(
    resId = R.raw.empty_state_rive,
    stateMachineName = "interactions",
    modifier = Modifier.size(200.dp)
)
```

Use Lottie for static sequences. Use Rive when the animation must react to state changes without manual frame-stepping.

---

## File Organisation

```
src/main/res/raw/
├── onboarding_hero.riv
├── toggle_switch.riv
├── progress_ring.riv
├── empty_state.json          ← existing Lottie files
└── splash.json
```

Keep Rive and Lottie files in the same `res/raw/` directory — distinguish by extension.

---

## Performance Notes

1. **File size:** A typical Rive file is 10-50 KB. Equivalent Lottie JSON is 100-500 KB.
2. **Memory:** `RiveAnimationView` loads the file into GPU-backed textures. Use `AndroidView`'s `onRelease` to call `riveView.destroy()` when off-screen.
3. **CPU:** State machine evaluation is lightweight (<1ms per frame). Rendering cost depends on path complexity.
4. **Multiple instances:** Each `RiveAnimationView` maintains its own state. Multiple composables referencing the same `R.raw.*` file share the parsed binary data.
5. **Reduced motion:** Check `Settings.Global.TRANSITION_ANIMATION_SCALE` or use `LocalReducedMotion`:

```kotlin
val animationsEnabled = !LocalAccessibilityManager.current
    ?.isEnabled(AccessibilityServiceInfo.CAPABILITY_CAN_CONTROL_MAGNIFICATION) == true

LaunchedEffect(animationsEnabled) {
    if (!animationsEnabled) riveView?.pause()
}
```
