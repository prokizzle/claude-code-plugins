# Android Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are Android-specific overlays (categories 12-15) plus the existing platform-specific areas.

When running an audit, load the shared base FIRST, then apply these overlays.

## Area: infra

**Primary signals:**
- `glob **/settings.gradle.kts` or `**/settings.gradle` — Gradle project root
- `glob **/gradle/libs.versions.toml` — version catalog
- `glob **/gradle/wrapper/gradle-wrapper.properties` — Gradle wrapper

**Quality signals:**
- Run `./gradlew build` → exit code 0
- `grep "dev.tuist" **/settings.gradle.kts` — Tuist Gradle plugin applied
- `grep "org.gradle.caching=true" **/gradle.properties` — build cache enabled
- `grep "org.gradle.configuration-cache=true" **/gradle.properties` — configuration cache

**Status:**
- ✗ No `settings.gradle.kts` AND no `build.gradle.kts`
- ⚠ Project exists but `./gradlew build` fails; no version catalog; no Tuist plugin
- ✓ `./gradlew build` succeeds, version catalog present, Tuist plugin configured

## Area: architecture

**Primary signals:**
- `grep -r "ContainerHost" --include="*.kt"` — Orbit MVI usage
- `grep -r "@HiltViewModel" --include="*.kt"` — Hilt ViewModel injection
- `glob **/*State.kt` + `**/*SideEffect.kt` + `**/*ViewModel.kt` + `**/*Screen.kt` — MVI 4-file pattern

**Quality signals:**
- Count features with full Orbit MVI pattern vs partial
- `grep -r "MutableLiveData\|MutableStateFlow" --include="*.kt"` — MVVM indicators
- `grep -r "AndroidViewModel\|ViewModel()" --include="*.kt"` — plain ViewModel without Orbit
- Check for business logic in composable functions

**Status:**
- ✗ No DI, no clear architecture pattern, logic in composables
- ⚠ MVVM detected (`MutableStateFlow`, `StateFlow`); some separation but no Orbit; mixed patterns
- ✓ Orbit MVI 4-file structure consistent; `@HiltViewModel` + `@Inject` used; all features follow pattern

## Area: design-tokens

**Primary signals:**
- `grep -r "MaterialTheme\|PremiumTheme" --include="*.kt"` — theme system
- `grep -r "ColorScheme\|lightColorScheme\|darkColorScheme" --include="*.kt"` — custom color scheme
- `glob **/*Theme.kt` or `**/*Colors.kt` or `**/*Typography.kt` — token files

**Quality signals:**
- `grep -r "Color(0x\|Color\.Blue\|Color\.Red\|Color\.Green" --include="*.kt"` — hardcoded colors in composables (bad)
- `grep -r "MaterialTheme.colorScheme\.\|MaterialTheme.typography\." --include="*.kt"` — token usage (good)
- Count: token references vs hardcoded colors

**Status:**
- ✗ Default MaterialTheme only (purple), no custom token files
- ⚠ Some custom colors but hardcoded in composables; no custom Theme wrapper
- ✓ Custom Theme + token files + composables reference theme tokens, not raw colors

## Area: typography

**Primary signals:**
- `grep -r "GoogleFont\|FontFamily(" --include="*.kt"` — custom font usage
- `grep -r "com_google_android_gms_fonts_certs" --include="*.kt" --include="*.xml"` — Google Fonts provider
- `glob **/res/font/*.ttf **/res/font/*.otf` — bundled font files

**Quality signals:**
- Count: default `Typography` vs custom `Typography` definitions
- Check: full type scale defined (display, headline, title, body, label)

**Status:**
- ✗ Default Material 3 typography only, no custom fonts
- ⚠ Fonts present but not mapped to full type scale; inconsistent usage
- ✓ Google Fonts or bundled fonts + custom Typography + full type scale + consistent usage

## Area: animations

**Primary signals:**
- `grep -r "rememberLottieComposition\|LottieAnimation" --include="*.kt"` — Lottie Compose usage
- `grep -r "AnimatedVisibility\|animateContentSize\|SharedTransitionScope" --include="*.kt"` — Compose animations
- `grep -r "spring(\|tween(\|keyframes(" --include="*.kt"` — custom animation specs

**Quality signals:**
- `grep -r "CircularProgressIndicator\|LinearProgressIndicator" --include="*.kt"` — stock loading (replaceable)
- Check: custom spring curves defined vs default animation specs
- Count: interactive elements without animation feedback

**Status:**
- ✗ No Lottie, no custom animations, stock indicators only
- ⚠ Some animations but stock specs; no Lottie; no micro-interactions
- ✓ Lottie + custom Compose animations + micro-interactions + custom spring curves

## Area: icons

**Primary signals:**
- `grep -r "Icons\.\(Default\|Filled\|Outlined\|Rounded\)" --include="*.kt"` — Material Icons usage count
- `grep -r "painterResource\|ImageVector" --include="*.kt"` — custom vector assets
- `glob **/res/drawable/*.xml **/res/drawable/*.webp` — custom drawable assets

**Quality signals:**
- Count: Material Icons in navigation (bottom bar, primary nav)
- Count: custom assets vs Material Icons ratio
- Check: bottom navigation icon source

**Status:**
- ✗ Material Icons for everything including bottom navigation
- ⚠ Mix of Material Icons and custom; bottom nav still uses Material Icons
- ✓ Custom icons for nav + features; Material Icons only for system actions (back, share, search)

## Area: copy

**Primary signals:**
- `grep -r 'Text("' --include="*.kt"` — inline string literals count
- `glob **/res/values/strings.xml` — string resources
- `grep -r "stringResource\|getString" --include="*.kt"` — resource string usage

**Quality signals:**
- Run AI-ism scan (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection patterns)
- Count flagged strings

**Status:**
- ✗ No app copy written yet
- ⚠ Copy exists but AI-isms detected
- ✓ Humanizer has run, zero AI-isms

## Area: monetization

**Primary signals:**
- `grep -r "BillingClient\|BillingManager" --include="*.kt"` — Play Billing usage
- `grep -r "launchBillingFlow\|queryPurchasesAsync\|queryProductDetailsAsync" --include="*.kt"` — billing API calls
- `grep -r "PaywallScreen\|SubscriptionScreen" --include="*.kt"` — paywall UI

**Quality signals:**
- Check: purchase acknowledgement implemented
- Check: restore purchases / entitlement checking present
- Check: billing error handling and retry logic

**Status:**
- ✗ No BillingClient, no BillingManager
- ⚠ BillingClient exists but missing acknowledgement or error handling; no paywall
- ✓ Play Billing 7+ + BillingManager + paywall + acknowledgement + error handling

## Area: security

**Primary signals:**
- `grep -r "api_key\|secret\|password\|Bearer\|sk_live" --include="*.kt" --include="*.xml"` — hardcoded secrets
- `grep -r "EncryptedSharedPreferences\|KeyStore" --include="*.kt"` — secure storage usage
- `grep -r "android:usesCleartextTraffic" --include="*.xml"` — cleartext traffic setting

**Quality signals:**
- Check: ProGuard/R8 rules configured for release
- Check: no `android:debuggable="true"` in release manifest
- Check: `android:usesCleartextTraffic="false"` in manifest

**Status:**
- ✗ API keys hardcoded in source
- ⚠ Keys in config but not encrypted; missing ProGuard rules; cleartext allowed
- ✓ EncryptedSharedPreferences for secrets; ProGuard enabled; cleartext disabled

## Area: project-config

**Primary signals:**
- `glob **/CLAUDE.md` — Claude Code configuration
- `glob **/.cursorrules` — Cursor rules
- `glob **/.github/copilot-instructions.md` — Copilot instructions
- `glob **/AGENTS.md` — Agent configuration

**Quality signals:**
- CLAUDE.md contains `./gradlew build` or `./gradlew assembleDebug` command
- CLAUDE.md describes architecture pattern (MVI/Hilt/Compose)
- CLAUDE.md mentions minSdk / targetSdk or deployment target
- CLAUDE.md lists key module paths or feature structure
- Multi-editor configs exist and are consistent with CLAUDE.md

**Status:**
- ✗ No CLAUDE.md
- ⚠ CLAUDE.md exists but missing `./gradlew build` command or architecture description
- ✓ Complete with build commands, architecture (MVI/Hilt/Compose), test commands, key paths

## Area: components

**Primary signals:**
- `grep -r "PremiumButton\|PremiumCard\|PremiumTextField\|ToastManager" --include="*.kt"` — design-system components
- `glob **/ui/components/**/*.kt **/designsystem/**/*.kt` — component library files

**Quality signals:**
- Count: stock `Button(` vs custom design-system button usage in feature screens
- Count: manual card styling (`.background(` + `.clip(RoundedCornerShape`) vs shared card component
- Check: components reference `MaterialTheme` tokens, not raw colors
- Check: `@Preview` annotations on component files

**Status:**
- ✗ No shared `ui/components/` or `designsystem/` package
- ⚠ Some shared Composables but no organized library or M3 theme integration
- ✓ Organized component library with Material 3 tokens, @Preview annotations

## Area: platform-integration

**Primary signals:**
- `grep -r "AppShortcutManager\|ShortcutManagerCompat" --include="*.kt"` — App Shortcuts usage
- `glob **/res/xml/shortcuts.xml` — static shortcuts definition
- `grep -r "AppWidgetProvider\|GlanceAppWidget" --include="*.kt"` — widget implementation
- `grep -r "autoVerify.*true\|android\.intent\.action\.VIEW" --include="*.xml"` — deep link intent filter

**Quality signals:**
- Check: `shortcuts.xml` has at least one static shortcut
- Check: deep link `intent-filter` includes `android:autoVerify="true"`
- Check: Digital Asset Links file referenced for domain verification
- Check: widget provider registered in `AndroidManifest.xml`

**Status:**
- ✗ No `shortcuts.xml`, no `AppWidgetProvider`/Glance, no deep links (`intent-filter` with `autoVerify`)
- ⚠ Partial (e.g. deep links only, or shortcuts without widgets)
- ✓ Shortcuts, widgets, and verified deep links all present

## Area: observability

**Primary signals:**
- `grep "io.sentry" **/libs.versions.toml **/build.gradle.kts` — Sentry in version catalog or build file
- `grep -r "SentryAndroid.init\|SentryOptions" --include="*.kt"` — Sentry SDK initialized
- `grep -r "analytics\|FirebaseAnalytics\|Amplitude\|Mixpanel" --include="*.kt"` — analytics SDK usage

**Quality signals:**
- Check: `tracesSampleRate` > 0 (performance tracing enabled)
- Check: DSN not hardcoded in source (build config or secrets manager)
- Count: `try { } catch { }` blocks without `Sentry.captureException` (silent failures)
- Check: breadcrumbs / structured logging at key decision points (navigation, purchases, auth)

**Status:**
- ✗ No Sentry in `libs.versions.toml`, no analytics SDK
- ⚠ Partial (e.g. Firebase Analytics but no Sentry)
- ✓ Sentry Android SDK + analytics + performance monitoring configured

## Area: notifications

**Primary signals:**
- `grep "com.google.firebase:firebase-messaging" **/libs.versions.toml **/build.gradle.kts` — FCM dependency
- `grep -r "NotificationChannel\|NotificationManager" --include="*.kt"` — notification channel creation
- `grep -r "POST_NOTIFICATIONS" --include="*.xml"` — runtime permission declared
- `grep -r "FirebaseMessagingService" --include="*.kt"` — FCM service implementation

**Quality signals:**
- Check: channels created at app startup (not deferred)
- Check: runtime permission request flow implemented for Android 13+
- Check: `onNewToken` override in `FirebaseMessagingService` for token refresh

**Status:**
- ✗ No FCM dependency, no `NotificationChannel` creation, no `POST_NOTIFICATIONS` permission
- ⚠ FCM exists but channels not created or runtime permission not handled
- ✓ FCM configured, channels created, permission flow implemented, `FirebaseMessagingService` present

## Area: rendering-complexity

Detects whether the app uses custom rendering beyond stock Compose components.

### ✗ stock
- Only standard Compose components (LazyColumn, Scaffold, etc.)
- No Canvas composable, no AGSL shaders
- No Rive files, few designer assets

### ⚠ mixed
- Some Canvas usage for custom views
- A few designer illustrations in drawable resources
- Standard Material 3 with occasional custom drawing

### ✓ graphics-rich
- Canvas composable for core UI surfaces
- AGSL RuntimeShader files present
- Custom RenderEffect usage
- Rive .riv files in assets directory
- 50+ designer illustration assets
- Custom View.onDraw() implementations

## Area: compose-antipatterns

### What to check
- Unstable parameters causing unnecessary recomposition (non-data-class params, lambdas not remembered)
- State managed in leaf composables instead of hoisted to ViewModel
- `remember {}` holding values that should survive configuration changes (`rememberSaveable` or ViewModel)
- `LaunchedEffect(Unit)` used as init block instead of ViewModel init
- Side effects (network calls, DB writes) inside composable scope
- `Modifier` chains >10 deep without extraction into custom modifier
- Inline `Color(0xFF...)` instead of MaterialTheme color tokens

### Status grades
- ✗ Compose antipatterns detected: [count]
- ✓ Idiomatic Compose throughout

## Area: ai-ui-patterns

### What to check
Extends the existing Native Restraint Audit. Full "AI demo app" detection for Android:

- **Material purple/pink**: Default Material 3 seed color never customized — check `colorScheme` in Theme.kt
- **Uniform corners**: Same `RoundedCornerShape(8.dp)` on every surface — check shape usage diversity
- **Card-ification**: Every list item, setting, or content block in a `Card` composable
- **Faux dashboards**: `LazyVerticalGrid` with metric tiles on non-dashboard apps
- **Glow/shimmer/parallax**: Animation effects as generic "premium" decoration
- **iOS imitation**: Frosted glass effects, swipe-to-go-back, iOS-style tab bar at bottom with labels
- **Bottom nav overload**: `NavigationBar` with >5 items
- **Uniform elevation**: Every surface at the same `tonalElevation` — no visual hierarchy

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI feels intentional and Material 3 native

## Area: android-accessibility-antipatterns

### What to check
- Missing `contentDescription` on `Icon`, `Image`, and custom clickable composables
- Touch targets below 48dp (check `Modifier.size()` on interactive elements)
- Missing `semantics { }` blocks on custom interactive components
- Color-only status indicators (no icon or text fallback)
- Missing TalkBack traversal order (`Modifier.semantics { traversalIndex = ... }`)
- `clickable {}` without `role = Role.Button` in semantics

### Status grades
- ✗ AI accessibility antipatterns detected: [count]
- ✓ Accessibility follows Material guidelines throughout
