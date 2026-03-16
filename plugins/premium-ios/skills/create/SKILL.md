---
name: create
description: Use when creating new design system elements, animations, typography, custom icons, illustrations, or paywall views for an iOS app. Triggers on 'create design system', 'add animations', 'set up typography', 'generate icons', 'build paywall', 'create iOS design', 'design my app'
---

# iOS Create

Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

Present what needs creation:
```
Creative elements to build:

  design-system: ✗ No custom theme — need palette + tokens + components
  animations:    ✗ No premium animations
  typography:    ✗ No custom fonts
  icons:         ✗ No custom icon set (SF Symbols only)
  monetization:  ✗ No paywall view (StoreKit configured by init)

Create all? Or pick areas: [design, animations, typography, icons, paywall]
```

## Step 2: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 Theme Selection

Use `/brainstorming` + sequential-thinking to choose direction:
- Which preset fits? (ocean / forest / sunset / lavender / custom)
- Light + dark mode palette
- Brand personality → color/typography mood

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.2 Apply Design Tokens

From `references/native-design-tokens.md`:
- Update `ColorTokens.swift` with chosen palette (light + dark)
- Update `TypographyTokens.swift` with chosen type scale
- Verify `SpacingTokens.swift` and `ShadowTokens.swift` are appropriate

### 2.3 Build Components

From `references/native-components.md`:
- `PremiumButton` — primary, secondary, destructive variants
- `PremiumCard` — elevated, outlined variants
- `PremiumTextField` — with floating label, validation states
- `ToastManager` — success, error, info notifications
- Apply design tokens to all components

## Step 3: Animation Creation

If `animations` is missing:

Use sequential-thinking to plan integration points per `references/native-animations.md`.

### Complex animations:
- **Onboarding:** `PulseAnimation`, `WaveAnimation`, `FloatingParticles`
- **Loading states:** `PremiumSkeleton` shimmer, `LoadingDots`
- **Success/error:** `SuccessCheckmark` with trim animation
- **Celebration:** `ConfettiEffect`

### Micro-interactions:
- Button feedback: `.sprayEffect(trigger:)`, `.riseEffect(trigger:)`
- Card interactions: `.glowEffect(trigger:)`
- Tab switching: `.irisTransition()`
- Delete: `.shakeEffect(trigger:)`
- Purchase success: `.bounceEffect(trigger:)`, `.confettiEffect(trigger:)`

### Navigation transitions:
- Hero: `matchedGeometryEffect`
- Page: `.slideFromRight`, `.slideFromBottom`, `.scaleUp`
- Dismiss: `.swipeToDismiss()`

## Step 4: Typography Creation

If `typography` is missing:

1. Use `google-font-downloader` skill to download fonts
2. Convert woff2 → ttf if needed (`fonttools` from setup.sh)
3. Add font files to project resources
4. Register in `UIAppFonts` (Tuist Info.plist)
5. Map to typography tokens via `WhiteLabelConfig.fontFamily`
6. Update `TypographyTokens.swift` with custom font family

**Research integration:** If design-inspiration research exists, suggest fonts that match competitor quality level and category tone.

## Step 5: Icon + Illustration Creation

If `icons` is missing:

### 5.1 Custom Icon Set

Use nova-canvas MCP to generate complete set. See `references/bedrock-assets.md`:
- **Tab bar icons** — NEVER use SF Symbols for these
- **Feature section icons** — match design system style
- **Settings menu icons** — consistent with set
- Generate ALL in one batch for visual consistency
- Only keep SF Symbols for system actions (back, share, search)

### 5.2 Illustrations

Use sequential-thinking to plan illustration needs:
- Onboarding screens
- Empty states
- Section headers
- Error states

Include theme color palette in all nova-canvas prompts.
Cache with Nuke, display with `LazyImage`.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Paywall Creation

If paywall view is missing (but StoreKit is configured by `init`):

Build paywall using:
- `PremiumCard` for plan options
- `PulseAnimation` or `SuccessCheckmark` for premium badge
- `.confettiEffect()` + `.bounceEffect()` on purchase success
- Design tokens for consistent styling
- Feature comparison list
- Social proof elements (review count, "X people upgraded this week")

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

## Step 7: Verify

Run `tuist build` to ensure all new code compiles. Preview key screens if simulator available. Report what was created.
