# Expo Refactor

Refactor existing Expo/RN code to premium-stack conventions.

## Detection

Run `references/detection-rules.md`. Focus on needs-work areas.

Then run the anti-AI-slop audit checklist at the end of `premium-core/references/design/principles.md` against the codebase. That checklist is what separates 'refactored to the stack' from 'no longer looks machine-made' — a codebase can pass every architectural check below and still read as AI-generated.

## Architecture -> Zustand

Extract state from components into lib/stores/. Use selectors, keep stores focused.

## Design Tokens -> Unistyles

Replace ad-hoc styles with Unistyles theme tokens; ensure light/dark. Target shape and the completeness bar: `premium-core/references/design/tokens.md`. Expo specifics (including the Unistyles v2-vs-v3 API break, and the `expo-system-ui` root background that prevents the dark-mode white flash): `premium-core/references/design/adapters/expo.md`.

Uniform spacing/radius/elevation is a top-three AI tell — see `premium-core/references/design/principles.md` §2 for the thresholds (radius <= 3 distinct values, <= 3 elevation levels per screen).

## Components -> Premium Library

Extract repeated patterns into components/ui/. Use variant/size props instead of duplicated styles.

## iOS 26 -> @expo/ui

Add @expo/ui for native glass effects. Set deployment target to 26.0.

## Verify

npx expo start --ios
Run audit after all refactors.
