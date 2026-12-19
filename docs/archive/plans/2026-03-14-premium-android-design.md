# Premium Android Plugin Design

## Overview

A single orchestrator plugin for the feeling-mindful marketplace that transforms any Android project into a premium, production-ready app. Handles infrastructure (Tuist for Gradle + Gradle config), architecture (MVI with Orbit + Hilt), design system (custom Material 3 tokens, Lottie, Compose animations), monetization (Google Play Billing 7+), and asset generation (AWS Bedrock Nova Canvas/Titan).

Works for both new and existing projects.

## Plugin Structure

```
plugins/premium-android/
├── .claude-plugin/
│   └── plugin.json                    # Metadata, mcpServers (sequential-thinking)
├── skills/
│   └── premium-android-setup/
│       └── SKILL.md                    # Master orchestrator skill
├── references/
│   ├── mvi-orbit-pattern.md            # MVI with Orbit + Hilt DI
│   ├── premium-material3-theme.md      # Custom Material 3 tokens, typography, animations
│   ├── gradle-config.md               # build.gradle.kts templates, version catalogs, Tuist plugin
│   ├── play-billing.md                # Google Play Billing Library 7+ subscriptions
│   ├── compose-animations.md          # Lottie Compose + Compose animation recipes (Pow equivalent)
│   └── bedrock-assets.md              # Nova Canvas/Titan illustration generation (shared with iOS)
└── setup.sh                           # Installs Tuist CLI if missing
```

## Dependencies

Four libraries plus Tuist for Gradle infrastructure:

| Library | Purpose | iOS Equivalent |
|---------|---------|----------------|
| Lottie Compose (`airbnb/lottie-android`) | Rich animations: onboarding, loading, celebrations | Lottie |
| Hilt (`dagger.dev/hilt`) | Compile-time DI, Google official | Factory |
| Coil (`coil-kt/coil`) | Image loading/caching for Bedrock assets | Nuke |
| Orbit MVI (`orbit-mvi/orbit-mvi`) | MVI architecture framework | Custom MVI pattern |

Built-in (no library needed):
- Material 3 with custom tokens → replaces SwiftUI-Design-System-Pro
- Compose animations (AnimatedVisibility, shared elements) → replaces Pow
- Compose Navigation with shared element transitions → replaces swiftui-navigation-transitions
- Google Fonts downloadable at runtime → replaces google-font-downloader CLI

Infrastructure:
- Tuist Gradle plugin (`dev.tuist` v0.2.2) → remote cache, build/test insights, flaky test quarantine, bundle analysis

## Orchestrator Flow

### Phase 1 — Infrastructure Setup

1. **Install Tuist CLI** if missing (`curl -Ls https://install.tuist.io | bash`)
2. **Initialize Tuist** in Gradle project root: `tuist init`
3. **Apply Tuist Gradle plugin** in `settings.gradle.kts`:
   ```kotlin
   plugins {
       id("dev.tuist") version "0.2.2"
   }
   ```
4. **Enable Gradle build cache** in `gradle.properties`:
   ```properties
   org.gradle.caching=true
   org.gradle.configuration-cache=true
   ```
5. **Setup version catalog** (`gradle/libs.versions.toml`) with all dependencies:
   - Lottie Compose, Hilt, Coil, Orbit MVI
   - Jetpack Compose BOM, Navigation Compose, Material 3
   - Google Play Billing Library 7+
6. **Configure signing** in `build.gradle.kts` (debug + release keystore)
7. **Configure CLAUDE.md**:
   ```
   ## Build Commands
   - Build: ./gradlew build
   - Test: ./gradlew test
   - Lint: ./gradlew lint
   - Bundle analysis: tuist inspect bundle app.aab
   - Flaky tests: managed by Tuist quarantine
   ```

### Phase 2 — Architecture (MVI with Orbit + Hilt)

8. **Detect project state** — new vs existing, current architecture
9. **DI setup:**
   - New projects: Hilt with `@HiltAndroidApp`, `@AndroidEntryPoint`, `@Inject`
   - Existing projects: evaluate current DI, recommend migration path
10. **MVI with Orbit** for each feature:
    ```
    Feature/
    ├── FeatureState.kt        # Data class with UI state
    ├── FeatureSideEffect.kt   # Sealed class for one-shot events
    ├── FeatureViewModel.kt    # Orbit ContainerHost with @Inject services
    └── FeatureScreen.kt       # Composable, collects state, sends intents
    ```

### Phase 3 — Premium Design System

11. **Custom Material 3 theme** via sequential-thinking + brainstorming:
    - Custom `ColorScheme` with non-default palette (not the Material default purple)
    - Custom `Typography` with Google Fonts (downloaded at runtime via `GoogleFont()`)
    - Custom `Shapes` with intentional corner radii per component
    - Theme presets: serene (wellness), bold (finance), vivid (lifestyle), custom
12. **Lottie Compose integration:**
    - Onboarding flow illustrations
    - Loading states (replacing default circular progress)
    - Success/error feedback animations
    - Empty states, celebration moments
13. **Compose animation recipes** (Pow equivalent):
    - `AnimatedVisibility` with custom enter/exit specs for screen transitions
    - Shared element transitions via `SharedTransitionScope`
    - `animateContentSize` for expanding cards
    - Custom spring animations for button feedback
    - Particle/confetti effects via Canvas API
14. **Custom Google Fonts** at runtime:
    ```kotlin
    val provider = GoogleFont.Provider(
        providerAuthority = "com.google.android.gms.fonts",
        providerPackage = "com.google.android.gms",
        certificates = R.array.com_google_android_gms_fonts_certs
    )
    val fontFamily = FontFamily(Font(GoogleFont("Inter"), provider))
    ```
15. **Bedrock illustrations** — same as iOS, platform-agnostic Nova Canvas prompts

### Phase 4 — Monetization

16. **Google Play Billing Library 7+:**
    - `BillingClient` with Hilt DI
    - Subscription products: monthly, annual, lifetime
    - Purchase flow with `launchBillingFlow`
    - Subscription status via `queryPurchasesAsync`
    - Paywall Composable using Material 3 theme + Lottie
17. **Tuist bundle analysis:**
    - `tuist inspect bundle app.aab` for size tracking
    - PR comments with size diffs via GitHub integration

### Phase 5 — Audit

18. **Android-specific checks:**
    - `./gradlew lint` for standard Android lint
    - Compose best practices (stability, recomposition)
    - Accessibility (TalkBack, content descriptions, touch targets)
    - ProGuard/R8 rules for release builds
    - Tuist test insights for flaky test detection

## MCP Servers Bundled

- **sequential-thinking** — structured decision-making throughout orchestration

## Design Token Structure (Material 3)

```kotlin
// Custom color scheme
private val PremiumLightColors = lightColorScheme(
    primary = Color(0xFF1A1A2E),
    secondary = Color(0xFF16213E),
    tertiary = Color(0xFFE94560),
    background = Color(0xFFFAFAFA),
    surface = Color(0xFFFFFFFF),
)

// Custom typography with Google Fonts
private val PremiumTypography = Typography(
    displayLarge = TextStyle(fontFamily = interFamily, fontSize = 48.sp),
    headlineMedium = TextStyle(fontFamily = interFamily, fontSize = 24.sp),
    bodyMedium = TextStyle(fontFamily = interFamily, fontSize = 16.sp),
)

// Custom shapes
private val PremiumShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(16.dp),
)

// Applied via theme
@Composable
fun PremiumTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = PremiumLightColors,
        typography = PremiumTypography,
        shapes = PremiumShapes,
        content = content
    )
}
```

## Success Criteria

- `./gradlew build` succeeds with all dependencies resolved
- Tuist Gradle plugin collecting build + test insights
- MVI architecture with Orbit + Hilt in place for all features
- Custom Material 3 theme applied (not default Material purple)
- Lottie + Compose animations integrated
- Google Play Billing 7+ subscriptions configured and testable
- Tuist bundle analysis tracking APK/AAB size
- Lint + Compose best practices pass with no critical findings
