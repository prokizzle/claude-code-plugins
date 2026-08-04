# Adapter: Native (SwiftUI, with Compose notes)

How the platform-neutral core layer — `principles.md`, `tokens.md`, `strategies.md`,
`depth-and-motion.md` — is expressed in native SwiftUI, and where the full implementations already
live. This is the origin platform: almost every number in the core layer was extracted from the
`premium-ios` references, so this file is a pointer and a translation table, not a rewrite. Read the
core file for the rule and the threshold; come here for the API, the platform-specific caveat, and
the grep that checks it. Compose equivalents are noted where they are one line; deeper Android
material lives in `plugins/premium-android/references/`.

## Where the implementations live

| Core file | Full SwiftUI implementation |
|---|---|
| `tokens.md` | `plugins/premium-ios/references/native-design-tokens.md` — `ColorTokens`, `Spacing`, `TypographyTokens`, `ShadowTokens`, `CornerRadius`, `AnimationTokens` |
| `tokens.md` (theming, white-label) | `plugins/premium-ios/references/native-theme-engine.md` — `ThemeManager`, `ThemeProvider`, `EnvironmentValues.colors`, `WhiteLabelConfig` |
| `strategies.md` | `plugins/premium-ios/references/visual-strategies.md` — `VisualStrategy`, `StrategyTokens`, per-strategy nav / search / collection / empty-state containers |
| `depth-and-motion.md` | `plugins/premium-ios/references/native-animations.md`, `native-chrome-theming.md` |
| `principles.md` | `plugins/premium-ios/references/premium-design-system.md` (the thesis), `detection-rules.md` + `audit.md` (the graded checks) |

Do not duplicate code from those files here or in product code. Import the token types, then
reference them.

## Tokens

| Core token | SwiftUI expression | Compose |
|---|---|---|
| `color.*` semantic roles | `ColorTokens` struct read via `@Environment(\.colors)`; injected once by `ThemeProvider` at the app root | `MaterialTheme.colorScheme`, plus a `staticCompositionLocalOf` for roles M3 lacks |
| `content.on.<role>` | SwiftUI has no built-in pairing. Add explicit `onPrimary`, `onSuccess`, … fields to `ColorTokens`; a role without its pair is an incomplete token | free: `onPrimary`, `onError`, … |
| `space.*` (2/4/8/12/16/24/32/48) | `Spacing.xxs … .xxxl`, plus `Spacing.grid(_:)` for multiples beyond 48 | a `Dp` object; M3 ships no spacing scale, define one |
| `type.*` (10 styles) | `FontStyle(size:weight:lineHeight:letterSpacing:)` + `.typography(_:customFont:)` modifier | `Typography` slots; `TextStyle` carries `lineHeight` and `letterSpacing` natively |
| `elevation.1…5` | `ShadowTokens.level1 … level5` + `.elevation(_:)`; opacity/blur/y match the core table exactly | `Surface(tonalElevation =, shadowElevation =)`, or `Modifier.shadow(elevation, shape, ambientColor, spotColor)` |
| `radius.*` | `CornerRadius.none/sm/md/lg/xl/xxl/full` = 0/4/8/12/16/24/999 — this is the core's **compact** column | `PremiumShapes` in `premium-material3-theme.md` = 6/10/16/24/32, the core's **soft** column |
| `motion.*` + springs | `AnimationTokens.instant/fast/standard/slow`, `.springSmooth/.springLively/.springBouncy` | `spring(dampingRatio, stiffness)` — different parameterization, map by character (see below) |
| layer / z-order | no registry; layers are the presentation API you choose (below) | same |

Three platform notes on tokens:

- **Corner style.** iOS corners are squircles. Use `RoundedRectangle(cornerRadius:style:.continuous)`
  or `.clipShape(.rect(cornerRadius: r, style: .continuous))`. A circular-arc corner on an iOS
  surface is a small, constant "not native" signal. Compose has no continuous corner; `RoundedCornerShape`
  is circular by design and that is correct there.
- **Radius column.** Pick one column product-wide, per `tokens.md` section 6. iOS ships compact,
  Material ships soft. A ported app that keeps iOS radii on Compose looks undersized.
- **Concentric nesting** (outer radius minus padding) is manual on both platforms. Compute it, do
  not eyeball it.

## Typography: the one rule SwiftUI cannot express directly

`tokens.md` specifies an absolute line height per style. SwiftUI has no absolute line-height API —
`.lineSpacing` adds *leading between* lines. The working translation:

```
.lineSpacing(style.lineHeight - style.size)
```

This produces the correct inter-line rhythm and an incorrect block height: the text block gains
roughly `(lineHeight - size)` of extra height overall, so a body block sits about half a leading
lower than its container implies. Where block-edge alignment matters (cards, list rows, tight
headers), compensate with `.padding(.vertical, -(lineHeight - size) / 2)`. For exact metrics, back
the text with `AttributedString` carrying an `NSParagraphStyle`. Compose expresses this natively
via `TextStyle(lineHeight = 24.sp)`; no workaround needed there.

Two more:

- **Dynamic Type.** Fixed point sizes break accessibility text sizes. Register custom fonts and use
  `Font.custom(name, size:, relativeTo:)`, and `@ScaledMetric` for any spacing that must scale with
  them. Treat the token sizes as the values at the `.large` content size.
- **Never the system font as the brand voice.** `.system(...)` is the fallback path in
  `TypographyModifier`, not the product's face. Register the family in `Info.plist` `UIAppFonts`
  (Tuist-generated config) and pass it through `WhiteLabelConfig(fontFamily:)`.

## Strategy

`strategies.md` names Editorial / Spatial / Cinematic. On iOS these are the `VisualStrategy` enum,
and their consequences are `StrategyTokens` (`header`, `card`, `navChrome`, `transition`, `search`,
`tab`, `collection`), injected alongside colors:

```
.environment(\.colors, themeManager.colorTokens)
.environment(\.strategyTokens, strategyTokens)
```

Rules that carry over unchanged, with their SwiftUI consequence:

- **The shell is single-strategy.** Inject `strategyTokens` once at the root. A screen that reads
  `@Environment(\.strategyTokens)` and then substitutes a different set has broken the rule.
- **Stock screens stay stock.** Settings, auth, permission prompts, errors, and legal use `Form`,
  `List`, and the system alerts/dialogs. `visual-strategies.md` marks each pattern with a "When
  Native … Is Acceptable" section — those sections are the default, not the fallback.
- **Chrome.** Editorial receding chrome = `.toolbarBackground(.hidden, for: .navigationBar)` plus a
  scroll-offset preference key driving the title crossfade over the first 120pt. Spatial persistent
  bar = default `UINavigationBarAppearance` configured with `configureWithDefaultBackground()` so
  the system material (and Liquid Glass on iOS 26) survives. Cinematic auto-hide = a timer plus
  `.opacity` on an overlay, at 200ms in and out. See `native-chrome-theming.md`.
- **Search.** `.searchable` inherits `.tint(colors.primary)` and is the right answer on utility
  lists and settings filters. Custom search overlays are Editorial/Cinematic-only, and never mixed
  into native chrome on the same screen.

## Depth and layers

SwiftUI has no z-layer registry, so the layer model from `depth-and-motion.md` maps onto
presentation APIs. Choosing the right API *is* the layer decision:

| Layer | SwiftUI | Compose |
|---|---|---|
| 0 Canvas / 1 Content | view tree, `ScrollView`, `List` | same |
| 2 Raised | `ButtonStyle` press state, drag preview | `collectIsPressedAsState()` |
| 3 Chrome | `.toolbar`, `.safeAreaInset(edge:)` | `Scaffold` slots |
| 4 Floating | `.overlay(alignment:)`, `.popover` | `Popup`, `Snackbar` host |
| 5 Modal | `.sheet`, `.fullScreenCover`, `.alert`, `.confirmationDialog` | `ModalBottomSheet`, `Dialog` |

`.zIndex` is only for ordering siblings inside one `ZStack`. Reaching for it to fake a layer means
the wrong presentation API was chosen.

- **Dark-mode depth.** `.shadow` is nearly invisible on a dark canvas. Per `depth-and-motion.md`,
  raise the surface instead: dark `ColorTokens` must define distinct `surface` and `surfaceVariant`
  values, and levels 1-3 in dark should read as fill differences. SwiftUI has no tonal-elevation
  primitive, so this is explicit token work; Compose gets it free from `Surface(tonalElevation =)`.
- **Shadow color is not black.** `ShadowTokens` uses `.black.opacity(...)` as shipped. Override the
  color to the palette's darkest neutral on any tinted background.
- **Materials over hand-rolled blur.** `.background(.ultraThinMaterial)` / `.thinMaterial` /
  `.regularMaterial` adapt contrast automatically; `.blur(radius:)` does not. Cap at two translucent
  surfaces per screen and give each a hairline border at 0.08-0.12 opacity. On iOS 26, let
  `configureWithDefaultBackground()` keep Liquid Glass rather than painting a custom bar.
- **Scrims.** Sheets: `.presentationBackground(...)` plus the system dimming. In-tree overlays: an
  explicit `Color.black.opacity(0.32-0.40)` light, `0.48-0.60` dark.

## Motion

`AnimationTokens` maps 1:1 to the core duration and spring tables — SwiftUI's
`spring(response:dampingFraction:)` uses the same parameterization the core file names, so
`spring.smooth` is literally `response: 0.4, dampingFraction: 0.8`. Compose uses
`stiffness`/`dampingRatio`; map by character, not by arithmetic (smooth ≈ 0.8-0.9 / 200-300,
lively ≈ 0.6-0.7 / 300-400, bouncy ≈ 0.4-0.5 / 400+).

- **Continuity** is `matchedGeometryEffect(id:in:)`, or on iOS 18+ `.matchedTransitionSource(id:in:)`
  on the source paired with `.navigationTransition(.zoom(sourceID:in:))` on the destination. Compose:
  `SharedTransitionLayout` with `Modifier.sharedElement` / `sharedBounds`.
- **Press feedback** is a `ButtonStyle` reading `configuration.isPressed` — scale 0.97, spring
  response 0.25 / damping 0.70. This is the only state feedback an iPhone user gets, so it is not
  optional.
- **Stagger** uses the helper in `native-animations.md`: 50ms per item, capped at 8.
- **Haptics** at commit points only: `.sensoryFeedback(.selection, trigger:)`,
  `.success`, `.error`. Not on every animation.
- **Two-pattern budget.** `native-animations.md` and `premium-design-system.md` list far more
  effects (`riseEffect`, `irisTransition`, `shakeEffect`, `confettiEffect`, `WaveAnimation`,
  `FloatingParticles`) than any one product may ship. Pick one primary-path transition plus one
  fallback; celebration effects appear at exactly one moment.
- **Reduced motion.** `@Environment(\.accessibilityReduceMotion)`. Substitute per the core table —
  cross-fade at 200ms, no translation, no overshoot — never merely shorten the duration. Android has
  no Compose environment value for this; read `Settings.Global.ANIMATOR_DURATION_SCALE`.
- Animate transform and opacity only. `.animation` on a frame or font size forces a layout pass per
  frame and looks it.

## The six interaction states on a touch platform

`principles.md` section 6 requires rest, hover, focus, active, disabled, loading. Two of the six are
platform-conditional and the honest position is:

- **Hover exists only with a pointer** — iPadOS with a trackpad, macOS, visionOS. Use `.onHover` and
  `.hoverEffect(.highlight)`; do not fake it on iPhone. On iPhone the rule reduces to five states and
  the pressed state carries the load the hover state carries elsewhere.
- **Focus is not automatic.** iOS draws a system focus ring only for Full Keyboard Access and only on
  focusable elements. Custom controls need `.focusable(true)` and `@FocusState` to participate at
  all, and `.focusEffectDisabled()` must never appear on an interactive element. Verify with Full
  Keyboard Access enabled, not by reading the code.

Disabled and loading are ordinary view state; enumerate them in the `ButtonStyle` or the component,
not at each call site.

## Iconography

Core rule: zero emoji, one icon collection, system glyphs only in expected positions. On iOS the
system collection is SF Symbols, and it is the single loudest native AI tell. `premium-design-system.md`
holds the full allowlist. Short form: SF Symbols are acceptable for back/forward, share, search,
compose, delete, and settings; they must be replaced with custom vector artwork in the tab bar,
feature and section icons, onboarding steps, settings rows, and empty states. Generate the whole set
in one batch, export as PDF vector, size at 16/20/24/32. Compose: the same rule against
`Icons.Default.*`.

## Checks

Runnable against a SwiftUI codebase. Every count should be zero unless noted. Graded versions of
these live in `plugins/premium-ios/references/detection-rules.md` (areas: design-tokens, typography,
animations, icons, ai-ui-patterns, ios-accessibility-antipatterns) and are driven by `audit.md`.

```
rg 'Color\(hex:|Color\(red:'  Sources --glob '!**/Tokens/**'   # raw color literals
rg '\.padding\([0-9]|\.frame\((width|height): [0-9]' Sources   # off-token spacing
rg '\.font\(\.system\(' Sources                                 # bypassing .typography()
rg '\.shadow\(' Sources --glob '!**/Tokens/**'                  # ad-hoc elevation
rg 'Animation\.(easeIn|easeOut|easeInOut|linear|spring)\(' Sources --glob '!**/Tokens/**'
rg 'Image\(systemName:|systemImage:' Sources                    # compare against the allowlist
rg '[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]' Sources             # emoji in strings
rg 'focusEffectDisabled'  Sources                               # suppressed focus
```

Visual checks the compiler cannot run:

- **Grayscale test** — `.grayscale(1.0)` on a preview root, or Accessibility Inspector's color
  filters, on the three most important screens. Hierarchy must survive.
- **Contrast** — no runtime API. Use Xcode's Accessibility Inspector audit, in both color schemes,
  and check `@Environment(\.colorSchemeContrast)` handling for Increase Contrast.
- **Dynamic Type** — preview at `.accessibility3` minimum; clipped or overlapping text is a defect.
- **Full Keyboard Access pass** — tab through every screen; a lost focus indicator is a defect.
- **Reduced Motion pass** — enable it in Settings and re-run the primary flow; a cross-fade
  substituted for a `matchedGeometryEffect` frequently exposes a layout the shared element was
  hiding.
