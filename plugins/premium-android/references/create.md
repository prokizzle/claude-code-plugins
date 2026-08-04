# Android Create

Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 0: Detect Visual Complexity

Check the `rendering-complexity` detection area result:

- If **✓ graphics-rich** or user explicitly requests custom graphics:
  → Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (graphics mode) first to establish rendering layer choices and asset pipeline
  → Then continue with the standard create flow below for remaining stock components

- If **⚠ mixed**: Ask the user whether they want the graphics-rich workflow for custom portions
- If **✗ stock**: Proceed with standard create flow (design tokens, component library, OmniLottie)

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

Present what needs creation:
```
Creative elements to build:

  design-system: ✗ No custom theme — need palette + tokens + components
  animations:    ✗ No premium animations
  typography:    ✗ No custom fonts
  icons:         ✗ No custom icon set (Material Icons only)
  monetization:  ✗ No paywall screen (BillingManager configured by init)

Create all? Or pick areas: [design, animations, typography, icons, paywall]
```

## Core Rule: Native Restraint

Premium Android output should feel like a confident native Compose app, not a demo of every effect Compose can produce.

Before creating custom chrome, cards, or motion, decide:
- what should stay plain/native because it is already clear
- where brand expression actually improves comprehension or trust
- which patterns would make the app feel generic, over-decorated, or copied from another platform

## Step 2: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 Theme Selection

Use `npx skills use obra/superpowers@brainstorming` + thinking-graph to choose direction:
- Which palette direction fits? (serene / bold / vivid / custom)
- Light + dark mode color schemes
- Brand personality → color/typography mood
- Which surfaces should remain plain/native instead of cardified
- Motion posture: restrained / expressive / minimal

Record a single `android-design-direction` decision with:
- palette direction
- typography posture
- shape posture
- motion posture
- icon posture
- surfaces that should intentionally remain native/plain

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.2 Apply Material 3 Tokens

From `references/premium-material3-theme.md`:
- Update `PremiumColors.kt` with chosen `lightColorScheme` + `darkColorScheme` (not default purple)
- Update `PremiumTypography.kt` with chosen type scale and font family
- Update `PremiumShapes.kt` with intentional corner radii
- Keep dynamic color opt-in only if it strengthens the brand rather than replacing it
- Verify dark mode coverage for all token pairs

### 2.3 Build Components

Premium composable components:
- Start from standard Material 3 components and wrap only where the product needs stronger identity or reusable behavior
- `PremiumButton` — filled, outlined, text variants with restrained feedback
- `PremiumCard` — elevated, outlined variants only where grouping or emphasis is genuinely useful
- `PremiumTextField` — with label animation, validation states, error styling
- `PremiumSnackbar` — success, error, info variants
- Apply theme tokens to all components
- Do **not** turn every list row, filter chip, or settings option into a premium component for its own sake

## Step 3: Animation Creation

If `animations` is missing:

Use thinking-graph to plan integration points per `references/compose-animations.md`.
Reuse the recorded `android-design-direction` so motion density matches the product.

### Lottie Compose animations for:
- Onboarding flow illustrations, if they improve comprehension
- Loading states only when a skeleton or restrained progress treatment is not enough
- Success/error feedback
- Empty states with a clear first action
- Celebration moments (subscription purchase or major milestone only)

```kotlin
val composition by rememberLottieComposition(LottieCompositionSpec.RawRes(R.raw.success))
LottieAnimation(composition, iterations = 1)
```

### Compose animation recipes:
- **Screen transitions:** subtle fade/slide with custom spring specs
- **Navigation:** `SharedTransitionScope` only when the same content persists between screens
- **Button feedback:** restrained scale/alpha feedback for key actions
- **Card expansion:** `animateContentSize` with premium spring curves
- **Celebration:** Canvas-based confetti particles only for rare, earned moments
- **Tab switching:** `AnimatedContent` with crossfade when it improves orientation

### Micro-interactions:
- Button press: scale + alpha spring animation on primary or high-value actions
- Card tap: elevation change with spring only if the card is truly interactive
- Pull-to-refresh: keep native unless a branded treatment clearly helps
- Swipe-to-delete: animated background reveal
- Purchase success: restrained confirmation first; confetti only if the product tone earns it

## Step 4: Typography Creation

If `typography` is missing:

### 4.1 Google Fonts (Runtime Download)

No CLI tool needed — Android downloads Google Fonts at runtime:

```kotlin
val provider = GoogleFont.Provider(
    providerAuthority = "com.google.android.gms.fonts",
    providerPackage = "com.google.android.gms",
    certificates = R.array.com_google_android_gms_fonts_certs
)
val fontFamily = FontFamily(
    Font(GoogleFont("Inter"), provider, FontWeight.Normal),
    Font(GoogleFont("Inter"), provider, FontWeight.SemiBold),
    Font(GoogleFont("Inter"), provider, FontWeight.Bold),
)
```

### 4.2 Map to Typography

Map chosen font to Material 3 Typography with full type scale:
- `displayLarge` through `displaySmall`
- `headlineLarge` through `headlineSmall`
- `titleLarge` through `titleSmall`
- `bodyLarge` through `bodySmall`
- `labelLarge` through `labelSmall`

**Research integration:** If design-inspiration research exists, suggest fonts that match competitor quality level and category tone.

## Step 5: Icon + Illustration Creation

If `icons` is missing:

### 5.1 Custom Icon Set

Use Bedrock Image MCP to generate complete set. See `references/bedrock-assets.md`:
- **Bottom navigation icons** — prefer a custom set when tabs are product-defining; keep system icons when clarity is stronger
- **Feature section icons** — match design system style
- **Settings menu icons** — consistent with set
- Generate ALL in one batch for visual consistency
- Only keep Material Icons for system actions (back, share, search)

### 5.2 Illustrations

Use thinking-graph to plan illustration needs:
- Onboarding screens
- Empty states
- Section headers
- Error states

Include theme color palette in all Bedrock Image prompts.
Cache with Coil, display with `AsyncImage`.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Paywall Creation

If paywall screen is missing (but BillingManager is configured by `init`):

Build paywall using:
- Material 3 `Card` composables for plan options, with emphasis coming from typography, spacing, and comparison clarity first
- Subtle premium badge treatment only if it fits the product tone
- Custom spring animation on purchase success only if it improves feedback without cheapening the moment
- Theme tokens for consistent styling
- Feature comparison list
- Social proof elements only if they are real and trustworthy
- Avoid faux urgency, decorative glow, or effect-heavy pricing cards as a substitute for clear value

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

## Step 7: Verify

Run `./gradlew build` to ensure all new code compiles. Preview key screens if emulator available. Report what was created, which `android-design-direction` was recorded, and what intentionally remained native/plain.
