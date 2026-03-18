---
name: premium-android-create
description: Use when creating new design system elements, animations, typography, custom icons, illustrations, or paywall screens for an Android app. Triggers on 'create design system', 'add animations', 'set up typography', 'generate icons', 'build paywall', 'create Android design', 'design my app'
---

# Android Create

Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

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

## Step 2: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 Theme Selection

Use `/brainstorming` + thinking-graph to choose direction:
- Which palette direction fits? (serene / bold / vivid / custom)
- Light + dark mode color schemes
- Brand personality → color/typography mood

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.2 Apply Material 3 Tokens

From `references/premium-material3-theme.md`:
- Update `PremiumColors.kt` with chosen `lightColorScheme` + `darkColorScheme` (not default purple)
- Update `PremiumTypography.kt` with chosen type scale and font family
- Update `PremiumShapes.kt` with intentional corner radii
- Verify dark mode coverage for all token pairs

### 2.3 Build Components

Premium composable components:
- `PremiumButton` — filled, outlined, text variants with animation feedback
- `PremiumCard` — elevated, outlined variants with `animateContentSize`
- `PremiumTextField` — with label animation, validation states, error styling
- `PremiumSnackbar` — success, error, info variants
- Apply theme tokens to all components

## Step 3: Animation Creation

If `animations` is missing:

Use thinking-graph to plan integration points per `references/compose-animations.md`.

### Lottie Compose animations for:
- Onboarding flow illustrations
- Loading states (replacing `CircularProgressIndicator`)
- Success/error feedback
- Empty states
- Celebration moments (subscription purchase)

```kotlin
val composition by rememberLottieComposition(LottieCompositionSpec.RawRes(R.raw.success))
LottieAnimation(composition, iterations = 1)
```

### Compose animation recipes:
- **Screen transitions:** `AnimatedVisibility` with custom spring specs
- **Navigation:** `SharedTransitionScope` for hero image transitions
- **Button feedback:** Custom `bounceClick` modifier with scale animation
- **Card expansion:** `animateContentSize` with premium spring curves
- **Celebration:** Canvas-based confetti particles
- **Tab switching:** `AnimatedContent` with crossfade

### Micro-interactions:
- Button press: scale + alpha spring animation
- Card tap: elevation change with spring
- Pull-to-refresh: custom Lottie header
- Swipe-to-delete: animated background reveal
- Purchase success: confetti burst + bounce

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

Use nova-canvas MCP to generate complete set. See `references/bedrock-assets.md`:
- **Bottom navigation icons** — NEVER use Material Icons defaults for these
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

Include theme color palette in all nova-canvas prompts.
Cache with Coil, display with `AsyncImage`.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Paywall Creation

If paywall screen is missing (but BillingManager is configured by `init`):

Build paywall using:
- Material 3 `Card` composables for plan options
- Lottie animation for premium badge
- Custom spring animation on purchase success
- Theme tokens for consistent styling
- Feature comparison list
- Social proof elements (review count, "X people upgraded this week")

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

## Step 7: Verify

Run `./gradlew build` to ensure all new code compiles. Preview key screens if emulator available. Report what was created.
