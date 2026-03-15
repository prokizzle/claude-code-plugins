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
