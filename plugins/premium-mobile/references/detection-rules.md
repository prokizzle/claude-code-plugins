# Mobile Detection Rules (Expo)

Detection signals for each area. Used by all verb skills.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- ✗ Missing — primary signals not found
- ⚠ Needs Work — primary found but quality fails
- ✓ Good — primary + quality pass

## Area: infra

**Primary:** glob **/app.json, glob **/app/_layout.tsx, glob **/package.json
**Quality:** npx expo start --ios succeeds, grep "expo-router" **/app.json
- ✗ No app.json AND no package.json
- ⚠ package.json but no app.json; OR Expo build fails
- ✓ npx expo start --ios succeeds

## Area: project-config

**Primary:** glob **/CLAUDE.md
**Quality:** CLAUDE.md contains Expo build commands, mentions Expo Router + EAS
- ✗ No CLAUDE.md
- ⚠ CLAUDE.md exists but missing build commands or architecture
- ✓ CLAUDE.md + build commands + architecture + conventions

## Area: architecture

**Primary:** grep '"zustand"' **/package.json, glob **/lib/stores/*.ts, grep "expo-router" **/app.json
**Quality:** Stores focused (one concern per file), selectors used, logic in stores not views
- ✗ No state management, logic in components
- ⚠ Some stores but inconsistent; mixed patterns
- ✓ Zustand stores consistent, logic separated from views, Expo Router typed routes

## Area: design-tokens

**Primary:** glob **/lib/theme/tokens.ts, grep "react-native-unistyles" **/package.json
**Quality:** Typed light/dark themes, spacing/radii/font tokens, platform-specific values
- ✗ No Unistyles config, no theme tokens
- ⚠ Unistyles installed but only defaults; missing custom tokens
- ✓ Full token system with light/dark, custom colors, spacing scale

## Area: components

**Primary:** glob **/components/ui/*.tsx
**Quality:** SurfaceCard/Button/GlassView with variant props, disabled/active states
- ✗ No shared component library
- ⚠ Some components but inconsistent API or missing variants
- ✓ Premium component library with variants, states, both color schemes

## Area: typography

**Primary:** grep "fonts" **/lib/theme/tokens.ts
**Quality:** Custom fonts via expo-font, tokens used consistently
- ✗ No typography tokens
- ⚠ Tokens defined but not consistently applied
- ✓ Custom fonts loaded, tokens used throughout

## Area: monetization

**Primary:** grep "react-native-purchases" **/package.json, glob **/lib/revenuecat.ts, glob **/lib/stores/useRevenueCatStore.ts
**Quality:** API keys via env vars, purchase/restore flows, entitlement guards
- ✗ No RevenueCat or IAP setup
- ⚠ RevenueCat installed but not configured; or missing store
- ✓ RevenueCat configured, store built, purchase/restore flows working

## Area: notifications

**Primary:** grep "expo-notifications" **/package.json
**Quality:** Notification listeners registered, permission flow, routing on tap
- ✗ No notification setup
- ⚠ expo-notifications installed but no handlers
- ✓ Listeners, permission flow, routing on tap

## Area: security

**Primary:** grep "EXPO_PUBLIC_" **/.env*
**Quality:** .env.local in .gitignore, no hardcoded API keys
- ✗ Secrets hardcoded in source
- ⚠ Some env vars but others hardcoded
- ✓ All secrets in env vars, .env.local gitignored

## Area: observability

**Primary:** grep "@sentry/react-native" **/package.json
**Quality:** Sentry.init called, error boundary, source maps in EAS builds
- ✗ No Sentry
- ⚠ Sentry installed but not initialized
- ✓ Sentry with tracing, error boundary, source maps

## Area: ios26-modernization

**Primary:** grep "deploymentTarget.*26" **/app.json, grep "@expo/ui/swift-ui" **/package.json
**Quality:** Liquid Glass used, iPad multitasking (UIRequiresFullscreen: false)
- ✗ Deployment target < 26, no native interop
- ⚠ iOS 26 target but no Liquid Glass or native features
- ✓ iOS 26, Liquid Glass via @expo/ui, iPad multitasking

## Area: platform-integration

**Primary:** grep "expo-linking" **/package.json, grep "scheme" **/app.json
**Quality:** Deep link handlers, URL routing on link
- ✗ No deep links, no URL scheme
- ⚠ URL scheme configured but no handlers
- ✓ Deep linking configured, URL scheme set, handlers in place

## Area: testing

**Primary:** glob **/__tests__/**
**Quality:** @testing-library/react-native used, coverage >= 80%
- ✗ No tests
- ⚠ Some tests but coverage < 80%
- ✓ Tests exist, coverage >= 80%
