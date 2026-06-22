# tvOS Human Interface Guidelines

10-foot UI design principles for Apple TV. Users sit 10 feet from a large screen and interact via the Siri Remote.

> **Axiom skill:** `npx skills use CharlesWiltgen/Axiom@axiom-tvos` — invoke for Apple HIG deep dives and WWDC design session references.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. Design decisions depend on:
- **Brand identity** — color palette, typography, and visual tone
- **Target audience** — age and accessibility needs affect font sizes and contrast
- **Content type** — media-heavy apps differ from utility apps in layout density

Do not proceed without this file.

## 10-Foot UI Principles

1. **Large and legible.** Everything must be readable from across the room.
2. **High contrast.** Text and interactive elements must stand out from backgrounds.
3. **Simple layouts.** Fewer elements per screen. No dense information panels.
4. **Focus-driven.** Visual hierarchy follows the focus engine, not tap targets.
5. **Immersive backgrounds.** Large screen = opportunity for rich visual design.
6. **Audio feedback over haptics.** Apple TV has no Taptic Engine.

## Typography

| Role | Minimum Size | Recommended |
|------|-------------|-------------|
| Large Title | 57pt | 76pt for hero text |
| Title | 48pt | — |
| Headline | 38pt | — |
| Body | 29pt | 31pt for comfort |
| Callout | 26pt | — |
| Caption | 23pt | Avoid for critical info |
| Footnote | 21pt | Only for metadata |

Rules:
- **Never** use text smaller than 21pt on tvOS
- Prefer system fonts (SF Pro) for readability at distance
- Custom fonts must be tested on a real TV from 10 feet
- Use font weight to create hierarchy (Bold titles, Regular body)
- Limit text blocks to 2-3 lines maximum — TV is not a reading device

## Color and Contrast

| Guideline | Rationale |
|-----------|-----------|
| WCAG AAA contrast (7:1) preferred | TVs have variable brightness and color calibration |
| Avoid thin lines (<2pt) | Disappear on lower-resolution TVs |
| Avoid subtle gradients for text backgrounds | Contrast varies across the gradient |
| Use solid backgrounds behind text | Guarantees readability over media imagery |
| Dark themes work best | Bright screens cause eye strain in dark rooms |
| Focused items: bright highlight | Must be instantly obvious which item has focus |

### Focus States

Every focusable element needs three visual states:

| State | Visual |
|-------|--------|
| Unfocused | Default appearance, slightly subdued |
| Focused | Elevated (scale + shadow), brighter, optional parallax |
| Pressed | Slight scale-down from focused state |

The `.card` button style provides these automatically. Custom views must implement them.

## Layout and Spacing

| Element | Size / Spacing |
|---------|---------------|
| Poster cards (portrait) | 400 x 600 pt |
| Poster cards (landscape) | 548 x 308 pt |
| Card spacing | 40-50pt between items |
| Section spacing | 60-80pt between shelves |
| Edge padding | 60pt minimum (overscan safe area) |
| Focus scale | 1.05-1.1x on focus |
| Shadow on focus | 10-20pt blur, 50% opacity black |

### Overscan Safe Zones

```
Screen: 1920 x 1080 pt
Safe area: 60pt inset from all edges
Usable area: 1800 x 960 pt
```

All interactive content and text must be within the safe area. Decorative backgrounds may extend full bleed.

## Poster Art Specifications

| Type | Size (@1x) | Size (@2x) | Aspect Ratio |
|------|-----------|-----------|-------------|
| Portrait poster | 400 x 600 pt | 800 x 1200 px | 2:3 |
| Landscape poster | 548 x 308 pt | 1096 x 616 px | 16:9 |
| Top Shelf inset | 1940 x 624 pt | 3880 x 1248 px | ~3.1:1 |
| Top Shelf sectioned | 404 x 608 pt | 808 x 1216 px | ~2:3 |
| App icon (large) | 400 x 240 pt | 800 x 480 px | 5:3 |
| App icon (small) | 400 x 240 pt | 800 x 480 px | 5:3 |

App icons on tvOS are layered (2-5 layers) for parallax on focus.

## Motion and Animation

| Principle | Detail |
|-----------|--------|
| Focus transitions | 0.2-0.3s ease-in-out for scale and elevation changes |
| Content loading | Fade-in (0.3s) for images loading in shelves |
| Screen transitions | Push navigation with matched geometry where possible |
| Reduce Motion | Respect `accessibilityReduceMotion` — disable parallax, simplify transitions |
| No constant animation | TV screens stay visible for long periods; constant motion is distracting |

## Audio Feedback

Since tvOS has no haptics, use audio for:
- Selection confirmation (subtle click)
- Error states (gentle alert tone)
- Success states (positive chime)
- Navigation boundaries (soft bump when reaching edge of list)

Use `AVAudioPlayer` with short, low-volume audio files. Respect the system mute state.

## Accessibility on tvOS

| Feature | Implementation |
|---------|---------------|
| VoiceOver | Fully supported — add `.accessibilityLabel()` to all focusable elements |
| Audio Descriptions | Provide for video content via `AVMediaSelectionOption` |
| Closed Captions | Support via `AVPlayer` subtitle tracks |
| Reduce Motion | Check `accessibilityReduceMotion`, disable parallax and complex transitions |
| Bold Text | Respect system bold text setting |
| Increase Contrast | Respect system high contrast mode |
| Switch Control | Ensure all actions reachable via focus engine |

## Anti-Patterns

| Do NOT | Do Instead |
|--------|------------|
| Use body text below 29pt | Minimum 29pt, prefer 31pt |
| Place text over complex backgrounds without scrim | Add dark gradient overlay behind text |
| Create dense data tables | Simplify to key metrics, large text |
| Use thin hairline dividers | Use spacing and contrast for separation |
| Rely solely on color for meaning | Pair with icons, text, or shape |
| Play looping background video indefinitely | Auto-pause after 30 seconds, show static frame |
| Ignore Reduce Motion preference | Simplify all transitions when enabled |
