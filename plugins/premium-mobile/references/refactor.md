# Expo Refactor

Refactor existing Expo/RN code to premium-stack conventions.

## Detection

Run references/detection-rules.md. Focus on needs-work areas.

## Architecture -> Zustand

Extract state from components into lib/stores/. Use selectors, keep stores focused.

## Design Tokens -> Unistyles

Replace ad-hoc styles with Unistyles createStyleSheet + theme tokens. Ensure light/dark mode.

## Components -> Premium Library

Extract repeated patterns into components/ui/. Use variant/size props instead of duplicated styles.

## iOS 26 -> @expo/ui

Add @expo/ui for native glass effects. Set deployment target to 26.0.

## Verify

npx expo start --ios
Run audit after all refactors.
