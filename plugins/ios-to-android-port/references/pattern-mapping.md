# iOS to Android Pattern Mapping

This is NOT a translation guide. Each mapping shows how to adapt the CONCEPT to Android-native idioms, not copy the iOS implementation.

## Architecture

| iOS Pattern | Android-Native Equivalent | NOT a 1:1 copy because... |
|---|---|---|
| MVI + Factory DI | MVI + Orbit + Hilt | Hilt is compile-time (Factory is runtime). Orbit has Container/Intent/State (Factory uses @Injected). |
| @Observable model | data class State | Compose uses immutable state snapshots, not mutable observable objects |
| SwiftUI View | @Composable function | Compose functions don't have a self/body. State hoisting replaces @State. |
| NavigationStack/Path | Navigation Compose + NavHost | Android uses route strings, not typed destinations. Deep links work differently. |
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
| swiftui-navigation-transitions | SharedTransitionScope | Built into Compose Navigation, no library needed |

## Data & Networking

| iOS | Android | Adaptation |
|---|---|---|
| URLSession | Retrofit / Ktor / OkHttp | Android has richer HTTP client ecosystem. Retrofit is most common. |
| SwiftData / Core Data | Room / SQLDelight | Room is the standard. SQLDelight for KMP. |
| UserDefaults | DataStore (Preferences) | DataStore is async and type-safe, unlike SharedPreferences |
| Keychain | EncryptedSharedPreferences / Keystore | Android uses the Keystore system for secure storage |
| FileManager | Context.filesDir / Context.cacheDir | Android scoped storage is more restrictive |

## Monetization

| iOS | Android | Adaptation |
|---|---|---|
| StoreKit 2 | Play Billing Library 7+ | Completely different API. Purchase flow, verification, acknowledgment all differ. |
| .storekit config file | Play Console product setup | Android products are configured in Play Console, not a local file |
| Transaction.currentEntitlements | BillingClient.queryPurchasesAsync | Different verification model |
| App Store subscriptions | Play Store subscriptions | Same concepts, different implementation |

## System Integration

| iOS | Android | Adaptation |
|---|---|---|
| Sign in with Apple | Google Sign-In / Credential Manager | Different auth providers |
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

| iOS (StoreKit 2) | Android (Play Billing 7) | Adaptation |
|---|---|---|
| `Product.products(for:)` | `BillingClient.queryProductDetailsAsync()` | Callback-based — wrap in coroutine |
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
| Badge count (`UNUserNotificationCenter.setBadgeCount()`) | `ShortcutBadger` or launcher-specific APIs | No standard badge API on Android — fragmented |

## Deep Links

| iOS (Universal Links) | Android (App Links) | Adaptation |
|---|---|---|
| `apple-app-site-association` JSON | `assetlinks.json` + `<intent-filter>` in AndroidManifest | Android needs BOTH server file AND manifest declaration |
| `NavigationPath` deep link handling | Navigation Compose `deepLinks` parameter on routes | Route strings with argument placeholders (`{id}`), not typed paths |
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
- Secure storage: Keychain → EncryptedSharedPreferences / Android Keystore

### Platform-Exclusive (No Shared Equivalent)
- HealthKit → Health Connect (Android equivalent, but separate integration)
- StoreKit → Play Billing (completely separate purchase flows and verification)
- CloudKit → No Android equivalent (use Firebase or Supabase instead)
- App Clips → Instant Apps (rare, different setup, usually not ported)
