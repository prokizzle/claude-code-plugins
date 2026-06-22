# Premium Design System Reference

## Foundation: Native SwiftUI (Zero Third-Party Dependencies)

The entire design system is built with native SwiftUI. No external UI libraries.

- Wrap root view in `ThemeProvider { }` for theme injection
- All components read from `@Environment(\.colors)`
- See detailed references:
  - `native-design-tokens.md` — color tokens, spacing grid, typography, shadows, animations
  - `native-theme-engine.md` — ThemeManager, ThemeProvider, runtime switching, white-labeling
  - `native-components.md` — PremiumButton, PremiumCard, PremiumTextField, badges, avatars, skeleton, toasts
  - `native-animations.md` — complex animations (Canvas tier), micro-interactions, navigation transitions

## Visual Strategy

Every screen belongs to a visual strategy — a cohesive set of layout, navigation, and motion rules selected by thinking-graph before any code is written. Strategies are not themes (colors/fonts); they are structural decisions about how the app feels to navigate.

**Three strategies:**

| Strategy | Character | When to Choose |
|----------|-----------|----------------|
| editorial | Strong reading hierarchy, selective imagery, quiet chrome | Content-forward apps, media, long-form reading |
| spatial | Structured utility surfaces, deliberate depth used sparingly | Productivity, tools, apps with layered information |
| cinematic | Immersive pacing, emotionally charged moments, restrained atmosphere | Onboarding, storytelling, brand showcases |

See `visual-strategies.md` for full container patterns, navigation chrome rules, and per-screen examples.

**VisualStrategy enum (brief):**
```swift
enum VisualStrategy {
    case editorial
    case spatial
    case cinematic
}
```

**Environment integration:**

`@Environment(\.strategyTokens)` lives alongside `@Environment(\.colors)` — both are injected by `ThemeProvider`. Strategy tokens carry layout constants (safe area insets, card depth offsets, transition curves) specific to the selected strategy.

`ThemeManager.strategy` holds the active strategy and can be changed at runtime. Thinking-graph records the chosen strategy in the knowledge vault so it stays consistent across sessions.

## Native Dignity

Premium on iOS does **not** mean more effects. It means stronger taste, clearer hierarchy, better product fit, and more restraint.

Default to:
- native controls where users expect native controls
- custom surfaces only where the brand or workflow truly benefits
- expressive motion only for high-leverage moments
- simple navigation chrome unless a custom shell clearly improves comprehension

If the app still feels intentional without gradients, glass, and decorative motion, the system is doing its job.

## Design Tokens Quick Reference

| Category | API | Examples |
|----------|-----|---------|
| Colors | `@Environment(\.colors)` | `.primary`, `.accent`, `.background`, `.success`, `.error` |
| Typography | `.typography()` | `TypographyTokens.headingH1` (32pt), `.bodyMedium` (16pt), `.caption` (12pt) |
| Spacing | `Spacing.*` | `.xs` (4pt), `.sm` (8pt base), `.lg` (16pt common), `.xxl` (32pt) |
| Shadows | `.elevation()` | `ShadowTokens.level1` through `.level5` |
| Corners | `CornerRadius.*` | `.sm` (4pt), `.md` (8pt), `.lg` (12pt), `.full` (pill) |
| Animation | `AnimationTokens.*` | `.fast`, `.standard`, `.springSmooth`, `.springBouncy` |

## Theme Presets

| Theme | Characteristics | Best For |
|-------|----------------|----------|
| ocean | Deep blues, calm teals, cool neutrals | Wellness, meditation, health |
| forest | Rich greens, earthy browns, warm neutrals | Nature, sustainability, outdoor |
| sunset | Warm oranges, soft pinks, golden accents | Social, lifestyle, creative |
| lavender | Soft purples, gentle grays, muted tones | Beauty, fashion, premium |
| custom | `WhiteLabelConfig` with brand colors + font | Any brand identity |

## Animation Integration Points

Two tiers. Use the right tier for the right moment.

**Tier 1 — Build-time animations (OmniLottie):**

OmniLottie plays pre-rendered Lottie files for moments where hand-crafted motion quality matters most:
- **Onboarding** — rich illustrative sequences, character animations
- **Empty states** — ambient looping scenes, branded illustrations
- **Celebrations** — success moments, milestone rewards, streak completions

See `references/omnilottie.md` for `OmniLottieView`, preload strategy, and file naming conventions.

**Tier 2 — On-demand / micro-interaction (native Canvas):**

Native Canvas animations for contextual, code-generated moments:
- **Contextual backgrounds** — `WaveAnimation`, `FloatingParticles` only when the screen genuinely benefits from atmosphere
- **Loading states** — `PremiumSkeleton` shimmer, `LoadingDots`
- **Success/error** — `SuccessCheckmark` with trim animation
- **Celebration fallback** — `.confettiEffect(trigger:)` only for rare, earned moments

**Micro-interactions (native, replaces Pow):**
- **Button feedback** — pick one restrained effect per app, such as `.riseEffect(trigger:)`
- **Card interactions** — subtle state confirmation, not ambient glow on every tap
- **Tab switching** — `.irisTransition()`
- **Notification entry** — subtle entry transition
- **Delete confirmation** — `.shakeEffect(trigger:)`

Choose a small motion vocabulary and repeat it. Do not stack every available effect into the same product.

**Navigation (native, replaces swiftui-navigation-transitions):**
- **Hero transitions** — `matchedGeometryEffect(id:in:)`
- **Page transitions** — `.slideFromRight`, `.slideFromBottom`, `.scaleUp`
- **Dismiss gestures** — `.swipeToDismiss()`

## Typography with Custom Fonts

1. Download via `npx skills use feeling-mindful/feeling-mindful-plugins@google-font-downloader`
2. Convert woff2 to ttf with `fonttools`
3. Register in `Info.plist` `UIAppFonts` (via Tuist config)
4. Set font family in `WhiteLabelConfig(fontFamily: "CustomFont")`

## Iconography: No SF Symbols, No Emojis

AI-coded apps are instantly recognizable by their heavy reliance on SF Symbols and emoji. Premium apps use original artwork.

**Rules:**
- NEVER use emojis in UI (no headings, buttons, labels, or list items)
- MINIMIZE SF Symbols usage — only acceptable for system-standard actions (back arrow, share, settings gear) where users expect the system icon
- PREFER custom icons generated with Nova Canvas or sourced from a custom icon set
- For tab bars, toolbars, and feature icons: generate custom vector-style icons via Bedrock

**Where SF Symbols are acceptable:**
- Navigation bar back/forward arrows
- System share sheet icon
- Standard toolbar actions (compose, delete, search)
- Accessibility-critical system icons

**Where SF Symbols must be replaced:**
- Tab bar icons (generate custom set via Bedrock)
- Feature/section icons throughout the app
- Onboarding step icons
- Settings menu icons
- Empty state illustrations (use OmniLottie or Nova Canvas instead — see `visual-strategies.md` for empty state patterns)
- Any icon that defines the app's visual identity

**Generation approach:**
- Use Nova Canvas to generate a consistent icon set matching the theme
- Prompt: "minimal vector icon, single color, [theme-accent-color], transparent background, [subject], app icon style, no text"
- Generate all icons in one session for visual consistency
- Export as PDF vector for resolution independence

## Forbidden Native AI Patterns

Do not default to:
- hero-header-by-default on ordinary screens
- glass/material on every major surface
- settings screens turned into card galleries without a usability reason
- dashboard metric tiles on apps that are not dashboard-led
- particles/confetti/glow used as generic premium dust
- replacing standard navigation/tab chrome just to look different
- empty states that are decorative but weak on first action
- custom iconography everywhere when a system icon would be clearer

## What Makes It "Premium" (Not Vibe-Coded)

- [ ] Visual strategy selected by thinking-graph and recorded in vault
- [ ] Screen patterns are strategy-aware or intentionally native with a clear reason
- [ ] Empty states guide the user to first value; illustration is optional, not the whole answer
- [ ] Navigation chrome is intentionally chosen; system default is acceptable when it is strongest
- [ ] Thinking-graph decided per-screen whether native or custom controls fit
- [ ] Intentional spacing using 8pt grid tokens, not arbitrary padding
- [ ] Semantic colors via `@Environment(\.colors)`, not hardcoded hex values
- [ ] Consistent elevation via shadow tokens across all cards
- [ ] Custom typography (not SF Pro default)
- [ ] Rich animation reserved for high-leverage moments only
- [ ] Micro-interactions limited to key actions and state changes
- [ ] Category-specific theme applied via ThemeManager, not manual styling
- [ ] Custom illustrations (Nova Canvas) not stock photos
- [ ] No emojis anywhere in the UI
- [ ] Custom icons instead of SF Symbols for app-defining visuals
- [ ] Tab bar uses custom icon set when it's part of brand identity
- [ ] Zero third-party UI dependencies (only Factory for DI, Nuke for images, Lottie for playback)
- [ ] The app would still feel intentional if decorative glass and gradients were removed
