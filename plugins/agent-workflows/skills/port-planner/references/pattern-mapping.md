# iOS to Android Pattern Mapping

This is NOT a translation guide. Each mapping shows how to adapt the CONCEPT to Android-native idioms, not copy the iOS implementation.

## Architecture

| iOS Pattern | Android-Native Equivalent | NOT a 1:1 copy because... |
|---|---|---|
| MVI + Factory DI | MVI + Orbit + Hilt | Hilt is compile-time (Factory is runtime). Orbit has Container/Intent/State (Factory uses @Injected). |
| @Observable model | data class State | Compose uses immutable state snapshots, not mutable observable objects |
| SwiftUI View | @Composable function | Compose functions don't have a self/body. State hoisting replaces @State. |
| NavigationStack/Path | Navigation Compose + NavHost, or Navigation 3 | Navigation Compose destinations are `@Serializable` types (2.8+); string routes are the older form. [Navigation 3](https://developer.android.com/guide/navigation/navigation-3) gives you the back stack as a list, which is closer to `NavigationPath`. Deep links work differently. |
| @Environment | CompositionLocal / Hilt | Android prefers DI over environment injection for services |

## UI Components

| iOS (SwiftUI) | Android (Compose) | Adaptation notes |
|---|---|---|
| List/ForEach | LazyColumn/LazyRow | Compose requires key parameter explicitly |
| NavigationSplitView | ListDetailPaneScaffold | Android adaptive layouts use WindowSizeClass |
| Sheet/fullScreenCover | ModalBottomSheet / Dialog | Bottom sheets are more idiomatic on Android than full-screen modals |
| TabView | NavigationBar + NavHost | Android uses bottom nav with NavHost, not tab content switching |
| .searchable | SearchBar + TopAppBar | Android search is typically in the toolbar |
| Alert | AlertDialog | Similar but different parameter structure |
| Menu/ContextMenu | DropdownMenu | Android uses anchored dropdowns, not context menus on long press |
| ScrollView | Column with verticalScroll / LazyColumn | Use LazyColumn for any list of items |

## Design System

| iOS | Android | Adaptation |
|---|---|---|
| SwiftUI-Design-System-Pro tokens | Material 3 custom theme | Android's built-in M3 tokens are more comprehensive -- customize, don't layer |
| Pow effects | Compose AnimatedVisibility + springs | No equivalent library -- use Compose animation APIs with custom spring specs |
| Lottie (SwiftUI) | Lottie Compose | Same animations, different API surface |
| Nuke image loading | Coil | Kotlin-first, Compose-native |
| Custom Google Fonts (file-based) | GoogleFont() provider (runtime) | Android downloads fonts at runtime -- no file bundling needed |
| swiftui-navigation-transitions | SharedTransitionScope | Part of Compose animation and works with Compose navigation, no third-party library needed |

## Data & Networking

| iOS | Android | Adaptation |
|---|---|---|
| URLSession | Retrofit / Ktor / OkHttp | Android has richer HTTP client ecosystem. Retrofit is most common. |
| SwiftData / Core Data | Room / SQLDelight | Room is the standard. SQLDelight for KMP. |
| UserDefaults | DataStore (Preferences) | DataStore is async and type-safe, unlike SharedPreferences |
| Keychain | DataStore encrypted with an Android Keystore key | The Keystore holds keys, not your data. Encrypt the data with a Keystore key (the `datastore-tink` artifact can help) and exclude the file from backup, because the key is not restored with it. Do not use EncryptedSharedPreferences: `androidx.security:security-crypto` is [deprecated](https://developer.android.com/jetpack/androidx/releases/security). |
| FileManager | Context.filesDir / Context.cacheDir | Android scoped storage is more restrictive |

## Monetization

| iOS | Android | Adaptation |
|---|---|---|
| StoreKit 2 | Current Play Billing Library | Each version stops being accepted for new apps and updates about two years after release. Check the [deprecation page](https://developer.android.com/google/play/billing/deprecation-faq) before you name a version. Completely different API. Purchase flow, verification, acknowledgment all differ. |
| .storekit config file | Play Console product setup | Android products are configured in Play Console, not a local file |
| Transaction.currentEntitlements | BillingClient.queryPurchasesAsync | Different verification model |
| App Store subscriptions | Play Store subscriptions | Same concepts, different implementation |

## System Integration

| iOS | Android | Adaptation |
|---|---|---|
| Sign in with Apple | Sign in with Google through Credential Manager | Different auth provider. The older Google Sign-In API is [no longer supported](https://developer.android.com/identity/legacy/gsi) |
| Push Notifications (APNs) | Firebase Cloud Messaging (FCM) | Different registration and payload models |
| WidgetKit | Glance (Jetpack) | Completely different widget system |
| App Intents / Shortcuts | App Actions / Shortcuts | Different declaration model |
| Core Location | FusedLocationProviderClient | Google Play Services location |
| Haptics (UIFeedbackGenerator) | HapticFeedbackConstants | Simpler API on Android |
| VoiceOver | TalkBack | Same concepts, different implementation details |

## Backend Services (Reuse As-Is)

These should NOT be re-implemented for Android. The Android app connects to the same backend:
- REST/GraphQL API endpoints
- Firebase Auth (if used -- supports both platforms)
- Firebase Firestore / Realtime Database
- Supabase
- Custom backend servers
- CloudKit -> CANNOT reuse. Need alternative (Firebase/Supabase).

## Anti-Patterns: What NOT To Do

- Do NOT copy SwiftUI view hierarchy into Compose -- redesign for Compose idioms
- Do NOT use UIKit bridge patterns -- go pure Compose
- Do NOT replicate iOS navigation exactly -- Android users expect bottom nav + back button
- Do NOT copy iOS permission flow timing -- Android has different permission UX expectations
- Do NOT copy iOS paywall UI pixel-perfect -- adapt to Material 3 design language
- Do NOT ignore platform-specific features (Android widgets, notification channels, dynamic color)

## Accessibility

| iOS | Android | Adaptation |
|---|---|---|
| VoiceOver + `accessibilityLabel` | TalkBack + `contentDescription` / `Modifier.semantics {}` | Compose uses `Modifier.semantics {}` block, not per-view modifiers |
| Dynamic Type (`UIFont.TextStyle`) | `sp` units + system font scale | Android scales automatically with `sp`, no explicit TextStyle enum |
| `accessibilityAction` | `Modifier.clickable` + custom semantics actions | Compose merges descendant semantics by default — different mental model |
| `.accessibilityElement(children: .combine)` | `Modifier.semantics(mergeDescendants = true)` | Same concept, different API |
| `UIAccessibility.post(.screenChanged)` | `AccessibilityManager.sendAccessibilityEvent()` | Android uses event types (TYPE_WINDOW_STATE_CHANGED) |

## Monetization (Detailed)

| iOS (StoreKit 2) | Android (Play Billing Library) | Adaptation |
|---|---|---|
| `Product.products(for:)` | `BillingClient.queryProductDetailsAsync()` | Callback-based; the `billing-ktx` artifact has the suspending `queryProductDetails()` |
| `product.purchase()` | `BillingClient.launchBillingFlow()` | Activity-scoped, not view-scoped. Requires Activity reference. |
| `Transaction.currentEntitlements` | `BillingClient.queryPurchasesAsync()` | Must verify with backend — Play doesn't have reliable local entitlements |
| `Transaction.updates` (async stream) | `PurchasesUpdatedListener` | Callback-based listener, not async stream |
| `StoreKit.Configuration` (test file) | License testers + Play Console | No local StoreKit-like config file on Android. Use Play Console test tracks. |
| `AppStore.sync()` (restore) | `BillingClient.queryPurchasesAsync()` | Same call as entitlement check — no separate restore API |

## Notifications

| iOS (APNs) | Android (FCM) | Adaptation |
|---|---|---|
| `UNUserNotificationCenter.requestAuthorization()` | `NotificationManagerCompat` + runtime permission (API 33+) | Android requires notification channels AND runtime permission |
| `UNNotificationContent` | `NotificationCompat.Builder` | Builder pattern, not struct initialization |
| Rich push (Notification Service Extension) | `FirebaseMessagingService` + custom layout | No extension model — handle in `onMessageReceived()` |
| `UNNotificationCategory` + actions | `NotificationCompat.Action` | Actions attached per-notification, not per-category |
| `UNNotificationSound.default` | `NotificationChannel.setSound()` | Sound set on channel, not per-notification |
| Badge count (`UNUserNotificationCenter.setBadgeCount()`) | Notification dots (Android 8+), from active notifications | Shown by launchers that support them. `NotificationChannel.setShowBadge()` turns them off, and `setNumber()` sets the count in the long-press menu. No standard API puts a number on the icon |

## Deep Links

| iOS (Universal Links) | Android (App Links) | Adaptation |
|---|---|---|
| `apple-app-site-association` JSON | `assetlinks.json` + `<intent-filter>` in AndroidManifest | Android needs BOTH server file AND manifest declaration |
| `NavigationPath` deep link handling | Navigation Compose `deepLinks` parameter on destinations | Typed: `navDeepLink<Profile>(basePath = "...")`. URI patterns with placeholders (`{id}`) are the older form. Navigation 3 matches deep links in your own code |
| `NSUserActivity` / Handoff | No direct equivalent | Use App Links + `SavedStateHandle` for state restoration |
| `webpageURL` on `NSUserActivity` | `intent.data` URI | Access incoming URL from Intent extras |
| `UIApplication.open(url)` | `startActivity(Intent(ACTION_VIEW, uri))` | Intent-based, not URL-based dispatch |

## Testing

| iOS | Android | Adaptation |
|---|---|---|
| Swift Testing (`@Test`, `#expect`) | JUnit 5 + Kotest | Kotest is closest to Swift Testing's DSL style |
| XCUITest | Compose Testing (`ComposeTestRule`) | Compose Testing is node-based (semantics tree), not element-based |
| `@MainActor` test isolation | `@get:Rule ComposeContentTestRule` | Different isolation model — Compose uses test rules |
| Preview-based visual testing | Compose Preview Screenshot Testing | Similar concept, different tooling |
| `XCTAssertEqual` | `assertEquals` (JUnit) / `shouldBe` (Kotest) | Kotest matchers feel more like Swift Testing `#expect` |

## Observability

| iOS | Android | Adaptation |
|---|---|---|
| Sentry iOS SDK (`SentrySDK.start()`) | Sentry Android SDK (auto-init via manifest) | Same org/project can receive both — shared dashboard |
| MetricKit (`MXMetricManager`) | Firebase Performance Monitoring | No direct MetricKit equivalent — Firebase Perf or custom Sentry transactions |
| OSLog / `Logger` | Timber | Timber is the standard Android logging facade |
| Instruments profiling | Android Studio Profiler | Different tool, same concepts (CPU, memory, network, energy traces) |
| `os_signpost` | `Trace.beginSection()` / `Trace.endSection()` | System trace API for custom performance markers |

## Shared Backend

The Android app connects to the SAME backend as iOS. No backend changes required for most features.

### Shared Verbatim
- Firebase (Auth, Firestore, Realtime Database, Storage)
- Supabase
- REST/GraphQL API endpoints
- Sentry org and projects (cross-platform error tracking)
- PostHog / Amplitude (analytics SDKs available on both platforms)

### Need Platform Adapters
- Push notification registration: APNs token (iOS) → FCM token (Android) — same backend topic/channel model, different token type
- Deep link routing: Universal Links → App Links — same URL scheme, different server verification file
- Secure storage: Keychain → DataStore encrypted with an Android Keystore key, excluded from backup

### Platform-Exclusive (No Shared Equivalent)
- HealthKit → Health Connect (Android equivalent, but separate integration)
- StoreKit → Play Billing (completely separate purchase flows and verification)
- CloudKit → No Android equivalent (use Firebase or Supabase instead)
- App Clips → No Android equivalent. [Google Play Instant](https://developer.android.com/topic/google-play-instant) ended in December 2025. Use App Links to the installed app or a web page
