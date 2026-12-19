# Expo / React Native

How the core files (`references/design-principles.md`, `references/tokens.md`,
`references/strategies.md`, `references/depth-and-motion.md`) are expressed in an Expo app on the New Architecture. This file does not restate the rules — it says
where each token category physically lives, which library owns it, which core rules React Native can
hold exactly, which it can only approximate, and which require a native module. Read the core file
for the *why* and the number; read this for the *where*.

**Stack used in the examples**: Expo SDK 54+, New
Architecture, Expo Router, `react-native-unistyles` (tokens/themes/variants),
`react-native-reanimated` (motion), `react-native-gesture-handler` (gestures),
`react-native-screens` via Expo Router (native chrome), `expo-font`, `expo-haptics`,
`react-native-svg` (icons), `@shopify/flash-list` (long lists). This is not an install list. If the
project styles with something else, such as NativeWind or plain `StyleSheet`, keep it and apply the
same rules there. Ask before adding a dependency.

---

## 1. Where the token layer lives

One file, `lib/theme/tokens.ts`, exports `lightTheme` and `darkTheme` as `as const` objects. It is
the only file in the repo permitted to contain a hex string or a bare number. Unistyles is registered
once in `unistyles.ts` (imported first from the root layout) with `adaptiveThemes: true` so the OS
color scheme drives the theme.

Unistyles v3 replaced the v2 `createStyleSheet` + `useStyles` pair with a `StyleSheet.create`
exported from `react-native-unistyles`, taking `(theme, rt)`; styles update in C++ without a React
re-render, and `rt` carries `rt.insets`, `rt.screen`, `rt.colorScheme`, `rt.themeName`,
`rt.fontScale`. Check the installed major before writing a component; the two APIs are not
interchangeable and mixing them silently produces unthemed styles.

The seven core categories map to seven keys: `colors`, `space`, `type`, `elevation`, `radius`,
`motion`, `layer`. Do not flatten `type` into loose `fontSizes` / `fontWeights` maps — a type token
must ship size, weight, lineHeight and letterSpacing together or call sites recombine them wrongly.

---

## 2. Color

- Three-tier architecture (primitive / semantic / component) survives verbatim; primitives are a
  non-exported `const palette` in the same file, `theme.colors` is the semantic layer.
- **RN has no cascade and no CSS custom properties.** There is no `currentColor` and no inherited
  text color past a single `<Text>` nesting level. Every `content.on.<role>` pair from `tokens.md`
  must be passed explicitly at the call site — which is why the pairs are mandatory here.
- Light and dark are two separate literal objects. Never spread `...lightTheme.colors` and override
  four keys — that is how a theme ends up with 23 light and 19 dark roles. `useColorScheme()` is for
  one-off branching only; theme resolution belongs to Unistyles' adaptive themes.
- Set `userInterfaceStyle: "automatic"` in `app.json`, and set the root window background with
  `expo-system-ui` `setBackgroundColorAsync` to the theme's `background`. Without it, every screen
  transition and every cold start flashes white in dark mode — a common and very visible defect in Expo apps.
- Android system bars need theming too: set their icon style with `expo-navigation-bar` and
  `expo-status-bar` to suit the active theme, and check what shows behind them in both themes.
- No contrast checker exists at runtime. Write a Node script that walks `tokens.ts` and asserts the
  `tokens.md` §2.3 ratios for both themes, and run it in CI. This is the only mechanical guard.

## 3. Spacing

The 8-grid transfers exactly: RN's density-independent units are already the core's bare numbers.
`gap`, `rowGap`, `columnGap` are supported and should carry list rhythm rather than per-child
margins — margin-based rhythm is what produces uniform spacing under refactor.

Screen insets come from `rt.insets` (Unistyles) or `useSafeAreaInsets()`
(`react-native-safe-area-context`). Never hardcode a status bar or home indicator height. Add the
inset to the token, do not substitute for it: `paddingBottom: theme.space.lg + rt.insets.bottom`.

## 4. Typography

- **Line height is absolute in RN, not a ratio.** The core scale's ratios must be pre-multiplied into
  pixel values in the token file (`{ size: 16, lineHeight: 24 }`). A component computing
  `size * 1.5` inline has bypassed the token layer.
- Load custom families with the `expo-font` config plugin (static embedding at build time) rather
  than the `useFonts` hook where possible — the hook path shows a frame of the system font before the
  swap, which is exactly the platform-default-font tell the core forbids.
- RN has no synthetic bold worth using: ship a real file per weight and reference it by
  `fontFamily: 'Inter-Bold'`, not `fontWeight: '700'` on a single-weight family. On Android
  especially, `fontWeight` against a family that has no such face silently renders the regular
  weight, and the >= 200 weight-spread rule fails invisibly.
- Set `includeFontPadding: false` on Android text styles. Without it Android adds font-metric padding
  that breaks every vertical rhythm measurement in the core spacing rules.
- `letterSpacing` is in absolute units on both platforms and matches the core's tracking column
  directly.
- **Font scaling:** RN scales text with the OS accessibility setting by default. Do not disable it
  with `allowFontScaling={false}`. Cap it — `maxFontSizeMultiplier` around 1.4 on display styles and
  1.6 on body — so the display-to-body ratio survives at large sizes without the layout breaking.
- **Honest deviation:** the core's 45-75 character measure is unreachable on a phone. At 16pt body
  with 20 insets a 390-wide screen holds roughly 40 characters, and that is the physical ceiling.
  Enforce the rule where it applies: constrain paragraph width on tablet, foldable and landscape, and
  never let a text column run the full width of an iPad.

## 5. Elevation and depth

- **Use `boxShadow`, not `elevation`.** RN 0.76+ on the New Architecture supports the `boxShadow`
  style prop on both platforms, which is the only way to express the core's five-level ladder
  faithfully — Android's legacy `elevation` prop takes a single dp number and gives you no
  independent control of opacity, blur or offset, so an `elevation`-based ladder collapses to
  something Android invents. Keep an `elevation` value in the token as a fallback for any legacy path
  only.
- Shadow color is the palette's darkest neutral, per core. On Android, shadow tinting only lands on
  API 28+; below that it renders near-black. Accept it, or use tonal elevation instead on Android.
- Tonal elevation (a lighter surface fill per level) is cheaper and more reliable than cast shadow on
  both platforms and is the correct default for Layers 1-3, exactly as the core says. In dark mode it
  is the *only* thing that works.
- **Layer 5 is native, not a `<Modal>` you built.** Expo Router's `presentation: 'modal'` and
  `formSheet` go through `react-native-screens`, which gives real sheet behavior — detents
  (`sheetAllowedDetents`), grabber, corner radius, and the scrim. A hand-rolled absolutely-positioned
  overlay loses the dismiss gesture and the accessibility semantics.
- Layer 4 (toasts, snackbars) has no portal primitive in RN. Mount a single host at the root layout
  above the navigator, or on iOS use `FullWindowOverlay` from `react-native-screens` so the toast
  clears native modals. Do not scatter per-screen overlays.
- **Blur is the weak point.** `expo-blur`'s `BlurView` is a genuine `UIVisualEffectView` on iOS and
  respects system materials. On Android there is no equivalent system material;
  `experimentalBlurMethod` renders a real-time blur that costs frames on mid-tier devices. Default to
  a near-opaque tonal surface on Android and reserve blur for iOS. On iOS 26, prefer
  `expo-glass-effect` (`isLiquidGlassAvailable()` guard) over a hand-rolled blur so the system
  handles contrast adaptation. The core cap of two translucent surfaces per screen is generous here;
  on Android treat it as zero.

## 6. Radius

Transfers exactly. Two RN-specific traps:

- `overflow: 'hidden'` is required on Android for a child image to respect the parent's radius, and
  it disables shadow on that same view. Put the shadow on an outer wrapper and the radius plus
  `overflow: 'hidden'` on an inner view. Concentric corners (outer radius minus padding) then work as
  the core describes.
- `borderCurve: 'continuous'` (iOS) gives the squircle rather than a circular arc. Use it on cards
  and sheets; it is a no-op on Android.

## 7. Motion

Reanimated owns all of it. `Animated` from `react-native` core is not an acceptable second system.

- The four duration tokens go in `theme.motion.duration`; easing curves are `Easing.bezier(...)`
  matching the core's cubic-beziers one to one.
- **Springs:** Reanimated's `withSpring` accepts either physical config (`mass`, `stiffness`,
  `damping`) or perceptual config (`duration`, `dampingRatio`). Use the perceptual form — it maps
  cleanly onto the core's response/damping-fraction column: `smooth` -> roughly
  `{ duration: 400, dampingRatio: 0.8 }`, `lively` -> `{ duration: 500, dampingRatio: 0.6 }`,
  `bouncy` -> `{ duration: 600, dampingRatio: 0.4 }`. These are perceptual equivalents, not a formal
  conversion of SwiftUI's `response`; tune on device and record the values in the token file.
- Worklets run on the UI thread, so `transform` and `opacity` animate off the JS thread. Everything
  else in the core's do-not-animate list will drop to the JS thread or force a layout pass. Layout
  changes go through Reanimated's `LinearTransition` / layout animations, not `LayoutAnimation` and
  not animated `height`.
- Entrance/exit: `entering` / `exiting` props with the built-in presets, `.delay()` for the 50ms
  stagger capped at 8 items. Directional consistency (core §3) means the exit preset must mirror the
  entering one — `SlideInRight` pairs with `SlideOutRight`, never `SlideOutLeft`.
- Scroll-linked effects use one `useAnimatedScrollHandler` per screen writing to one shared value,
  per the core's one-scroll-effect budget. Never read layout in a scroll handler.
- **Reduced motion needs deliberate handling.** Reanimated respects the OS setting by default by
  *skipping* the animation and jumping to the final value — which is the "delete the motion" outcome
  the core explicitly rejects. To implement the substitution table, read `useReducedMotion()` and
  branch to an explicit cross-fade, and pass `reduceMotion: ReduceMotion.Never` in that fade's own
  config so the runtime does not skip it. Do not use `ReducedMotionConfig` for this: it applies to the
  whole app and would re-enable every other animation. Verify with the OS
  toggle on a device, not the simulator setting alone.
- Haptics: `expo-haptics` at commit points only (`impactAsync` for selection, `notificationAsync`
  for success/error), per the core's commit-points-only rule.

## 8. The six interactive states

This is where the honest translation matters most.

| Core state | Expo expression |
|---|---|
| rest | base style |
| hover | **does not exist on phone.** Implement only if the app ships to iPad with a pointer, visionOS, or web via `Pressable`'s `onHoverIn`/`onHoverOut`. Otherwise mark it N/A and spend the budget on `active`. |
| focus | exists for hardware keyboard (iPad, Android with keyboard) and TV. `Pressable` `focusable` + `onFocus`/`onBlur`, `TextInput` `onFocus`. It is *not* the same as accessibility focus. |
| active/pressed | mandatory and load-bearing — on touch it is the entire feedback channel. Scale to 0.97 with the `press` spring (response 0.25 / damping 0.70) plus a surface tint. `Pressable`'s `android_ripple` alone is not enough; it is invisible on iOS. |
| disabled | `disabled` prop plus a token opacity, and `accessibilityState={{ disabled: true }}`. Opacity alone leaves the element focusable by screen readers as if live. |
| loading | in-place spinner or skeleton, with the control's width held so the button does not resize. Set `accessibilityState={{ busy: true }}`. |

`TouchableOpacity` is banned in this stack: its single opacity fade is the default-library look the
core forbids, and it cannot express the tint or the scale. Build one `Pressable`-based primitive with
Unistyles variants and use it everywhere.

## 9. Strategy expression (chrome, navigation, lists)

The strategy is chosen once per `strategies.md` and recorded with the project's design
decisions. It lands in the Expo Router layout tree:

- **Prefer native chrome.** `react-native-screens` exposes real UIKit navigation through Expo Router
  screen options — `headerLargeTitle`, `headerTransparent`, `headerBlurEffect`, `headerShadowVisible`.
  Editorial's receding-chrome-over-hero and Spatial's threshold-fill bar are both closer to correct
  with native headers plus one scroll-driven value than with a custom header view, and you keep the
  system's contrast adaptation and back gesture. The core's "never replace standard nav chrome purely
  to look different" is a hard rule here because the custom version also costs the swipe-back gesture.
- **Tabs:** the table in `strategies.md` §5 selects the treatment; `Tabs` from Expo Router carries it.
  A floating pill tab bar means `position: 'absolute'` plus bottom inset, and every scroll view below
  it needs matching `contentInsetAdjustmentBehavior` / bottom content padding or the last row is
  permanently unreachable. Check that before shipping the pill.
- **Lists:** `FlashList` for anything unbounded. Skeletons must reserve the row height the real
  content will take (core: within 10%). FlashList v1 also needs an accurate `estimatedItemSize`; v2
  measures items itself and no longer uses that prop.
  Shimmer is an opacity oscillation between 0.4 and 0.8 over 1.2-1.5s in Reanimated; do not pull in a
  gradient-sweep library, the sweep reads faster than the core allows and adds a gradient per row.

## 10. Icons

`@expo/vector-icons` ships with Expo and is therefore the highest-probability choice, which makes it
the exact tell `design-principles.md` §4 describes. Rules for this stack:

- Custom set as SVG components via `react-native-svg` + `react-native-svg-transformer`, drawn or
  chosen as one set, exported at the core's 16/20/24/32 sizes. This is the identity-defining path: tab bar,
  onboarding, feature rows, empty states.
- `expo-symbols` (`SymbolView`) is acceptable *only* in the core's system-glyph allowlist positions on
  iOS, and needs an SVG fallback for Android — a mixed SF-Symbols-on-iOS / vector-icons-on-Android app
  violates the one-collection rule.
- Never let `@expo/vector-icons` be the stopgap that ships.

## 11. Native module vs JavaScript

Write JS/Reanimated for: every token category, all transitions and gestures, press physics, layout
animation, skeletons, scroll-linked chrome. This covers the great majority of the core.

Reach for `@shopify/react-native-skia` *before* a native module for: mesh and multi-stop gradients, progressive
or variable blur, custom shaders, path-based decorative marks, blend modes, and any texture the core's
"atmosphere" allowance calls for. Skia is a single dependency and stays cross-platform.

Write a native module with the Expo Modules API only for:

- **System materials and iOS 26 Liquid Glass beyond what `expo-glass-effect` / `@expo/ui` expose** —
  specific `UIBlurEffect` styles, glass containers with custom morphing between elements.
- **Custom haptic patterns** — CoreHaptics on iOS, `VibrationEffect` composition on Android.
  `expo-haptics` presets cover commit points; a designed haptic signature does not exist in JS.
- **Typographic features** — optical sizing, true small caps, arbitrary OpenType feature settings.
  RN's `fontVariant` exposes a small fixed set; anything beyond it needs `NSAttributedString` /
  `Paint.setFontFeatureSettings`.
- **Native list/collection behavior** the strategy depends on: compositional layouts, native
  drag-and-drop reorder, large-title collapse variants beyond the built-ins.
- **Widgets, Live Activities, Dynamic Island, and chrome the OS renders itself** (share sheets,
  context menus) — no JS surface exists at all.

## 12. What React Native genuinely cannot match

State it plainly rather than faking it:

- **Android blur.** There is no system material. Substitute a tonal surface at the same elevation
  level. Do not ship a per-frame blur to hit visual parity with iOS.
- **Hover.** Absent on phones. Do not simulate it with a long-press preview; strengthen the pressed
  state instead.
- **UIKit's exact chrome curves** — rubber-band, title collapse, scroll edge effect — are
  approximable, not identical. Use the native header and accept its behavior rather than
  reimplementing 90% of it in a worklet.
- **Text rendering parity between platforms.** The same font at the same size sits on a different
  baseline on iOS and Android. Verify the display-to-body ratio on both and expect a small
  per-platform lineHeight correction — in the token file, never in components.
- **First-paint motion.** Anything animating during the splash-to-first-screen handoff will stutter.
  Hold the splash with `expo-splash-screen` until fonts and the theme are resolved, then present.

## 13. Mechanical checks

Run from the repo root; each maps to a core checklist item.

```
# raw color literals outside the token file
rg -n "#[0-9a-fA-F]{3,8}\b" app components --glob '!**/tokens.ts'
# off-grid spacing and inline shadows in components
rg -n "(padding|margin|gap)\w*:\s*(?!(?:0|2|4|8|12|16|24|32|48|56|64|72|80|88|96)\b)\d+" components -P
rg -n "shadow(Color|Opacity|Radius|Offset)|boxShadow" components
# duration literals outside the motion token
rg -n "duration:\s*\d+" app components --glob '!**/tokens.ts'
# banned primitives and stopgaps
rg -n "TouchableOpacity|@expo/vector-icons|allowFontScaling=\{false\}" app components
# emoji in user-facing strings
rg -nP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" app components lib
```

Then, on device: toggle OS dark mode, OS reduce-motion, and the largest accessibility text size, and
re-run the `design-principles.md` audit checklist against the result. All three toggles must be checked on
both an iOS and an Android build — a token set that only holds on one platform is not done.
