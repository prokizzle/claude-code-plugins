# Premium Design System Reference

## Foundation: Native SwiftUI (Zero Third-Party Dependencies)

The entire design system is built with native SwiftUI. No external UI libraries.

- Wrap root view in `ThemeProvider { }` for theme injection
- All components read from `@Environment(\.colors)`
- See detailed references:
  - `native-design-tokens.md` — color tokens, spacing grid, typography, shadows, animations
  - `native-theme-engine.md` — ThemeManager, ThemeProvider, runtime switching, white-labeling
  - `native-components.md` — PremiumButton, PremiumCard, PremiumTextField, badges, avatars, skeleton, toasts
  - `native-animations.md` — complex animations (Lottie replacement), micro-interactions (Pow replacement), navigation transitions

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

**Complex animations (native, replaces Lottie):**
- **Onboarding** — `PulseAnimation`, `WaveAnimation`, `FloatingParticles`
- **Loading states** — `PremiumSkeleton` shimmer, `LoadingDots`
- **Success/error** — `SuccessCheckmark` with trim animation
- **Empty states** — `WaveAnimation` or `FloatingParticles` as ambient background
- **Celebration** — `.confettiEffect(trigger:)`

**Micro-interactions (native, replaces Pow):**
- **Button feedback** — `.sprayEffect(trigger:)`, `.riseEffect(trigger:)`
- **Card interactions** — `.glowEffect(trigger:)` on tap
- **Tab switching** — `.irisTransition()`
- **Notification entry** — `.bounceEffect(trigger:)`
- **Delete confirmation** — `.shakeEffect(trigger:)`

**Navigation (native, replaces swiftui-navigation-transitions):**
- **Hero transitions** — `matchedGeometryEffect(id:in:)`
- **Page transitions** — `.slideFromRight`, `.slideFromBottom`, `.scaleUp`
- **Dismiss gestures** — `.swipeToDismiss()`

## Typography with Custom Fonts

1. Download via `google-font-downloader` skill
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
- Empty state illustrations (use native animations or Bedrock instead)
- Any icon that defines the app's visual identity

**Generation approach:**
- Use Nova Canvas to generate a consistent icon set matching the theme
- Prompt: "minimal vector icon, single color, [theme-accent-color], transparent background, [subject], app icon style, no text"
- Generate all icons in one session for visual consistency
- Export as PDF vector for resolution independence

## What Makes It "Premium" (Not Vibe-Coded)

- [ ] Intentional spacing using 8pt grid tokens, not arbitrary padding
- [ ] Semantic colors via `@Environment(\.colors)`, not hardcoded hex values
- [ ] Consistent elevation via shadow tokens across all cards
- [ ] Custom typography (not SF Pro default)
- [ ] Native complex animations for key moments (not just stock transitions)
- [ ] Native micro-interactions on every interactive element
- [ ] Category-specific theme applied via ThemeManager, not manual styling
- [ ] Custom illustrations (Bedrock) not stock photos
- [ ] No emojis anywhere in the UI
- [ ] Custom icons instead of SF Symbols for app-defining visuals
- [ ] Tab bar uses custom icon set, not SF Symbols
- [ ] Zero third-party UI dependencies (only Factory for DI, Nuke for images)
