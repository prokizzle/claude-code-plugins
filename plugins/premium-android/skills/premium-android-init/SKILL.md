---
name: premium-android-init
description: Use when scaffolding a new Android project or adding missing infrastructure. Detects what's missing (Gradle, version catalog, Tuist plugin, Hilt, Orbit, StoreKit-equivalent billing scaffold) and sets it up. Triggers on 'init Android project', 'setup Gradle', 'add dependencies', 'scaffold Android app', 'start Android project'
---

# Android Init

Scaffold missing infrastructure for an Android project. Detection-first: only creates what doesn't exist.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing`.

Additionally, detect notification infrastructure:
- Search for `NotificationManager` or `NotificationCompat` usage in Kotlin/Java sources
- Check `AndroidManifest.xml` for `POST_NOTIFICATIONS` permission
- Check Gradle files for `firebase-messaging` or `com.google.firebase:firebase-bom` dependency
- Search for third-party notification SDKs: OneSignal (`com.onesignal`), Amazon SNS (`com.amazonaws`)
- Check for `NotificationChannel` creation in Application class or startup code

Present findings:
```
Missing infrastructure:

  infra:          ✗ No version catalog or Tuist plugin
  design-tokens:  ✗ No custom theme system
  monetization:   ✗ No Play Billing configuration
  notifications:  ✗ No notification infrastructure detected

Already exists:
  architecture:   ✓ Orbit MVI pattern detected
  typography:     ⚠ (use /premium-android-configure to fix)

Init all missing? Or pick areas.
```

If notifications are needed but not set up, recommend: "Run `/premium-android-notifications` to set up push/local notification architecture."

## Step 2: Infrastructure Init

If `infra` is missing:

### 2.1 Gradle Setup

Create or update `settings.gradle.kts`:
```kotlin
plugins {
    id("dev.tuist") version "0.2.2"
}
```

Enable build optimizations in `gradle.properties`:
```properties
org.gradle.caching=true
org.gradle.configuration-cache=true
org.gradle.parallel=true
org.gradle.jvmargs=-Xmx4g
```

### 2.2 Version Catalog

Create or update `gradle/libs.versions.toml` with all dependencies. See `references/gradle-config.md` for the complete version catalog:
- Compose BOM, Material 3, Navigation Compose
- Hilt + KSP
- Orbit MVI (core, viewmodel, compose)
- Lottie Compose
- Coil Compose
- Google Play Billing 7+

### 2.3 App Build Config

Update `app/build.gradle.kts` with all plugins and dependencies via version catalog. See `references/gradle-config.md` for complete template.

### 2.4 Verify

```bash
./gradlew build
```

Must exit 0 before proceeding.

## Step 3: Design System Scaffold

If `design-tokens` is missing:

Create the **scaffold only** — empty token files and Theme wrapper. Actual design choices are made by `/premium-android-create`.

From `references/premium-material3-theme.md`:
- `PremiumTheme.kt` — wrapper composable
- `PremiumColors.kt` — light + dark `ColorScheme` with placeholder palette
- `PremiumTypography.kt` — `Typography` with default Material 3 type scale
- `PremiumShapes.kt` — `Shapes` with intentional corner radii

App entry point:
```kotlin
@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            PremiumTheme {
                AppNavigation()
            }
        }
    }
}
```

## Step 4: Monetization Scaffold

If `monetization` is missing:

### 4.1 BillingManager

Scaffold `BillingManager` from `references/play-billing.md`:
- `BillingClient` connection with retry logic
- Product detail queries
- Purchase flow with `launchBillingFlow`
- Entitlement checking via `queryPurchasesAsync`
- Purchase acknowledgement
- Wire with Hilt DI (`@Inject`, `@Singleton`)

## Step 5: CLAUDE.md

If no CLAUDE.md exists or build commands section is missing:

```markdown
## Build Commands
- Build: ./gradlew build
- Test: ./gradlew test
- Lint: ./gradlew lint
- Bundle analysis: tuist inspect bundle app.aab
- Flaky tests: managed by Tuist quarantine

Do NOT modify gradle/libs.versions.toml without updating build.gradle.kts.
```

## Step 6: Verify

Run `./gradlew build` to confirm clean setup with all dependencies resolved. Report what was created.
