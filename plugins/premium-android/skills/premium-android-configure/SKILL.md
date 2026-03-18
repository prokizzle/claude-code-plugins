---
name: premium-android-configure
description: Use when configuring an existing Android project — fix signing, update CLAUDE.md, set up ProGuard/R8, add build configs, configure Gradle completeness. Triggers on 'configure signing', 'fix build settings', 'update CLAUDE.md', 'add ProGuard rules', 'configure Android project'
---

# Android Configure

Fix configuration issues in an existing Android project. Detection-first: only fixes what's broken.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work` that are configuration-related (not code-level refactors).

Configuration areas:
- **infra** (⚠): Gradle project exists but build fails — likely missing deps or bad config
- **security** (⚠): Keys in config but not encrypted; missing ProGuard rules
- **monetization** (⚠): BillingClient exists but misconfigured

Present findings:
```
Configuration issues:

  signing:      ⚠ No signing config in build.gradle.kts
  proguard:     ⚠ No R8/ProGuard rules for release
  CLAUDE.md:    ⚠ Missing build commands section
  build-config: ⚠ No staging build type

Fix all? Or pick areas.
```

## Step 2: Signing Configuration

If signing needs work:
- Create `signingConfigs` block in `app/build.gradle.kts` — ask user for keystore path
- Configure debug signing with default debug keystore
- Configure release signing with properties file reference (not hardcoded)
- Add `signing.properties` to `.gitignore`
- Verify: `./gradlew assembleRelease` produces signed APK

## Step 3: ProGuard / R8 Rules

If ProGuard rules need work:
- Create or update `proguard-rules.pro` with rules for:
  - Orbit MVI (`org.orbitmvi.**`)
  - Hilt (`dagger.hilt.**`)
  - Play Billing (`com.android.billingclient.**`)
  - Lottie (`com.airbnb.lottie.**`)
  - Coil (`coil.**`)
  - Kotlin serialization (if used)
- Enable `minifyEnabled true` and `shrinkResources true` for release build type
- Verify: `./gradlew assembleRelease` succeeds without missing class errors

## Step 4: Build Types + Flavors

If build configs need work:
- Ensure `debug` and `release` build types exist
- Add `staging` build type if not present:
  - Separate `applicationIdSuffix ".staging"`
  - Debug-like `isDebuggable = true` with release-like ProGuard
  - Separate API endpoints via `buildConfigField`
- Add product flavors if multi-variant needed

## Step 5: CLAUDE.md Update

If CLAUDE.md is missing or incomplete:
- Check existing CLAUDE.md for build commands section
- Add missing sections (build commands, forbidden patterns)
- Do NOT overwrite existing user content

## Step 6: Notification Configuration

If notification infrastructure needs work:

### 6.1 Permissions
- Detect `POST_NOTIFICATIONS` in `AndroidManifest.xml`
- If missing, add `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`
- Verify runtime permission request exists for API 33+

### 6.2 Notification Channels
- Detect `NotificationChannel` creation in `Application.onCreate()` or app startup
- If missing, add `NotificationHelper.createChannels(this)` to `Application.onCreate()`
- Verify channels match app's notification use cases

### 6.3 FCM Configuration
- Detect `google-services.json` in `app/` directory
- Detect `com.google.gms.google-services` plugin in `app/build.gradle.kts`
- If FCM is intended but not configured, guide user through Firebase Console setup
- Verify `AppMessagingService` is declared in manifest

For full notification architecture setup (provider selection, WorkManager scheduling, rich notifications), run `/premium-android-notifications`.

## Step 7: Gradle Completeness

Ensure `./gradlew build` produces a fully configured project:
- All dependencies resolve from version catalog
- KSP and Hilt annotation processing configured
- Compose compiler plugin applied
- All resource directories referenced
- No manual IDE configuration needed after checkout

## Step 8: Verify

```bash
./gradlew build
```

Report what was configured. If build still fails, diagnose and suggest next steps.
