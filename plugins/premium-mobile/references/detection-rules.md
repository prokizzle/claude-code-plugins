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

---

# Visual Quality Areas

Everything above detects *plumbing* — does the stack exist and is it wired correctly. A codebase can
score ✓ on every area above and still look machine-generated, because none of them look at the
surface the user actually sees.

The areas below are the anti-AI-slop detectors. Thresholds come from
`premium-core/references/design/principles.md`; the Expo expression of each concept is in
`premium-core/references/design/adapters/expo.md`. Read the principle before grading — the grade is
a judgement against a stated threshold, not a grep count on its own.

## Area: animations

**Primary:** grep "react-native-reanimated" **/package.json, grep "useAnimatedStyle\|withSpring\|withTiming\|useSharedValue" **/*.tsx, grep "expo-haptics" **/package.json
**Quality:** custom spring configs (damping/stiffness) rather than bare defaults; `Layout`/entering/exiting transitions on list and screen changes; haptics bound to real state changes, not to every tap
- ✗ No Reanimated, or only core `Animated` with default easing — every transition is a fade
- ⚠ Reanimated present but stock curves only; no shared-element or layout transitions; haptics absent or fired indiscriminately
- ✓ Custom springs, layout/entering transitions on the screens that matter, haptics on meaningful state change only

Motion that decorates instead of clarifying is a tell — see `principles.md` (motion section) and
`design/depth-and-motion.md` for durations, easing, and reduced-motion behaviour. Verify
`useReducedMotion()` is honoured; unconditional animation is an accessibility failure and a slop signal.

## Area: icons

**Primary:** grep "@expo/vector-icons" **/*.tsx, grep "expo-symbols" **/*.tsx, grep "react-native-svg" **/package.json, glob **/assets/icons/**
**Quality:** ratio of custom SVG icons to default-set icons; what the tab bar and primary nav use
- ✗ `@expo/vector-icons` (or `expo-symbols`) for everything, including the tab bar
- ⚠ Mixed custom and default set, but tab bar / primary nav still on the default set
- ✓ One custom collection for nav and features; default set only for universal system actions (back, share, close)

`@expo/vector-icons` is the React Native equivalent of leaning on SF Symbols: instantly recognisable,
and it makes the app look like every other Expo app. `principles.md` §4 is a hard rule — zero emoji in
UI strings, one icon collection, never mixed.

## Area: copy

**Primary:** grep "<Text[ >]" **/*.tsx (inline string literal count), glob **/locales/**, grep "i18n\|expo-localization" **/package.json
**Quality:** run the AI-ism scan from `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)
- ✗ No app copy written yet, or every string inline with no i18n path
- ⚠ Copy exists but AI-isms detected (em-dash overuse, "seamless/effortless/elevate", signposting, hedging)
- ✓ Humanizer has run, zero AI-isms, strings centralised

Copy is the fastest tell to spot and the cheapest to fix. Grade it on every audit.

## Area: rendering-complexity

Detects whether the app draws anything itself or only composes stock React Native primitives.
Mirrors the same area in premium-ios; the grade is not a quality score on its own, it tells the
refactor and create paths how much visual ambition the codebase currently carries.

### ✗ stock
- Only core RN primitives — `View`, `Text`, `ScrollView`, `FlatList`, `Pressable`
- No Skia, no Rive, no Lottie, no custom `react-native-svg` drawing
- Few or no designer assets beyond the app icon and splash

### ⚠ mixed
- Some `react-native-svg` for custom shapes or illustrations
- A handful of designer assets; occasional Lottie file
- Standard navigation with occasional custom drawing

### ✓ graphics-rich
- `@shopify/react-native-skia` for core UI surfaces, shaders, or custom charts
- `rive-react-native` `.riv` files, or a substantial `lottie-react-native` set bound to real state
- Custom `react-native-svg` component library rather than one-off inline paths
- Meaningful designer illustration set in `assets/`
- `@expo/ui` used for genuinely native surfaces rather than as a shortcut

## Area: ai-ui-patterns

The direct anti-slop detector. Full detail and the numeric thresholds are in
`premium-core/references/design/principles.md`; check each pattern against it rather than eyeballing.

**What to check:**
- **Card-ification** — every content block is a `View` with `borderRadius` + shadow. Count distinct
  visual treatments; if there is only one, the screen has texture instead of hierarchy
- **Blur/glass overuse** — `expo-blur` `BlurView` or `expo-glass-effect` on more than ~30% of surfaces
- **Dashboard tiles** — `FlatList`/`FlashList` with `numColumns` rendering metric cards in an app that
  is not a dashboard
- **Hero headers** — large title + subtitle + image at the top of list, detail, settings and form
  screens. `principles.md` §3: hero blocks on at most 1 in 5 screens
- **Decorative empty states** — illustration-heavy empty state with no clear next action
- **Celebration effects with nothing to celebrate** — confetti, particles or glow not bound to a user achievement
- **Uniform spacing / radius / elevation** — `principles.md` §2: at most 3 distinct radii, at most 3
  elevation levels on any one screen, spacing on the 8pt grid with related items one step apart and
  unrelated groups at least two
- **System-font monotony** — no `expo-font` custom family; the whole app is the platform default at
  varying weights
- **Settings card gallery** — settings screen where every row is its own card instead of a grouped list
- **Missing interaction states** — `Pressable` with no pressed style, no focus treatment, no disabled
  treatment. `principles.md` treats absent states as a top-tier tell

### Status grades
- ✗ AI UI patterns detected: [count] findings — run the makeover path
- ⚠ Some patterns present but deliberate and justified for this product
- ✓ Surface reads as intentional; passes the `principles.md` audit checklist
