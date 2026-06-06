# Expo Strategy — Greenfield vs Brownfield

## Decision Tree

```
New app or existing native app?

├── Greenfield (new app)
│   Use: full -> init -> configure -> native-module? -> create -> paywall -> audit
│   - Expo SDK 54+ (New Architecture)
│   - Expo Router (file-based routing)
│   - EAS (builds, signing, submission)
│   - Unistyles (design tokens, themes, variants)
│   - Zustand (state management)
│   - RevenueCat (IAP)
│   - @expo/ui swift-ui (Liquid Glass on iOS)
│   - @expo/ui jetpack-compose (Material 3 on Android)
│
└── Brownfield (existing native iOS or Android app)
    Use: brownfield -> init -> native-module -> create -> audit
```

## Stack Map

| Concern | Greenfield | Brownfield (migrated) |
|---------|-----------|----------------------|
| Build | EAS | EAS + Xcode/Android Studio coexistence |
| Navigation | Expo Router | Expo Router + native bridges |
| UI | React Native + @expo/ui | RN + @expo/ui + remaining native screens |
| Design | Unistyles (typed themes) | Unistyles + existing native tokens |
| State | Zustand | Zustand + existing native state |
| IAP | RevenueCat | RevenueCat |
| Glass/M3 | @expo/ui swift-ui / jetpack-compose | @expo/ui + existing native |
| Platform APIs | Expo Modules API | Expo Modules API (wrapping existing) |
| Fonts | expo-font | expo-font |
| Animations | react-native-reanimated | reanimated + native animations |
| Notifications | expo-notifications | expo-notifications + existing push |
| CI/CD | EAS Submit | EAS Submit + existing CI |

## Prerequisites

- Node.js 20+, Expo CLI, EAS CLI
- Xcode 26+ (iOS), Android Studio (Android)
- Apple Developer account, Google Play Console account
- premium-core plugin, Axiom plugin

## Skills to Install (Hybrid Strategy)

| Skill | Purpose | Command |
|-------|---------|---------|
| expo-dev-client | Custom dev builds with native modules | `/find-skills expo dev client` |
| expo-module | Expo Modules API authoring | `/find-skills expo module` |
| expo-deployment | EAS build/submit/update workflows | `/find-skills expo deployment` |
| expo-ui-swiftui | @expo/ui SwiftUI interop | `/find-skills expo ui swiftui` |
| expo-ui-jetpack-compose | @expo/ui Jetpack Compose interop | `/find-skills expo ui jetpack compose` |

premium-mobile references these but does not duplicate their instructions. It provides the orchestrator layer.
