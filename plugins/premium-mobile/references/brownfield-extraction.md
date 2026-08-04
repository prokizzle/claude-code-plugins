# Brownfield Extraction -- Native to Expo

Extract existing native iOS/Android app into Expo Modules + Expo shell. Incremental migration.

## Decision: Full Extract vs Incremental

| App Size | Strategy |
|----------|----------|
| Small (< 20 screens, few native SDKs) | Full extract: Expo Modules for all native, rewrite UI in Expo Router |
| Medium (20-50 screens) | Incremental: most-used features first, complex screens stay native |
| Large (50+ screens) | Incremental: new features in Expo, migrate existing as needed |

## Phase 1: Audit Native App

Catalog every platform feature:

Feature              | Framework      | Classify as     | Priority
StoreKit IAP         | StoreKit 2     | Replace w/ RevenueCat | High
Push notifications   | UNNotificationCenter | Replace w/ expo-notifications | High
HealthKit            | HealthKit      | Expo Module     | Medium
Camera               | AVFoundation   | Use expo-camera | Low
WidgetKit            | WidgetKit      | Keep native     | Low
Live Activities      | ActivityKit    | Keep native     | Low

Classification:
- **Replace**: Use Expo or community package
- **Expo Module**: Wrap in Expo Modules API
- **Keep Native**: Too complex or platform-specific
- **Rewrite**: Redundant in RN

## Phase 2: Create Expo Modules

For each "Expo Module" feature:
npx create-expo-module my-ios-healthkit --platform ios

ios/MyIosHealthkitModule.swift:
import ExpoModulesCore
import HealthKit

public class MyIosHealthkitModule: Module {
  private let healthStore = HKHealthStore()
  public func definition() -> ModuleDefinition {
    Name("MyIosHealthkit")
    AsyncFunction("requestAuthorization") { (types: [String], promise: Promise) in
      var hkTypes = Set<HKObjectType>()
      var invalidTypes: [String] = []
      for type in types {
        if let identifier = HKQuantityTypeIdentifier(rawValue: type) {
          hkTypes.insert(HKQuantityType(identifier))
        } else {
          invalidTypes.append(type)
        }
      }
      if hkTypes.isEmpty {
        promise.reject("INVALID_TYPES", "No valid HealthKit types found. Invalid: \(invalidTypes.joined(separator: ", "))")
        return
      }
      healthStore.requestAuthorization(toShare: nil, read: hkTypes) { success, error in
        if let error = error { promise.reject("HEALTHKIT_ERR", error.localizedDescription) }
        else { promise.resolve(success) }
      }
    }
  }
}

src/index.ts:
import { requireNativeModule } from 'expo-modules-core';
const MyIosHealthkit = requireNativeModule('MyIosHealthkit');
export async function requestAuthorization(types: string[]): Promise<boolean> {
  return MyIosHealthkit.requestAuthorization(types);
}

## Phase 3: Create Expo Shell

1. Init Expo project at expo/ inside native repo
2. Configure app.json with native bundle identifier
3. Install expo-dev-client
4. Create dev build including Expo + native code
5. Wire native screens: navigationController.pushViewController(expoView)

## Phase 4: Incremental UI Migration

Start with low-risk screens (Settings, Profile, static content).

Pattern for each screen:
1. Create Expo Router route in app/
2. Rebuild UI in RN + Unistyles
3. Wire data via Zustand store (or bridge to existing native data layer)
4. Test in dev client
5. Remove native screen

## Phase 5: Verify

After each migration increment:
eas build --profile development --platform ios

Checklist:
- [ ] Migrated screen matches native look/feel
- [ ] Native screens still work
- [ ] Navigation between native and Expo screens seamless
- [ ] Deep links resolve correctly
- [ ] Push notifications still work
- [ ] IAP flows work (via RevenueCat)

Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-mobile` (audit mode) after each phase.
