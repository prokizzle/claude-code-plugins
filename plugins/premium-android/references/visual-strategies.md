# Visual Strategies Reference — Material 3

Three visual strategies — editorial, expressive, immersive — govern how every screen is composed on Android. Strategy selection happens once during the `create` flow and propagates via a `CompositionLocal`. All guidance targets Compose + Material 3 (M3) on API 31+.

Strategies decide density, surface hierarchy, color expression, and motion posture. They are **not** permission to add every Material You technique. Default to the most restrained expression that still fits the product.

---

## 1. Strategy Selection Framework

### Decision Criteria

| Signal | Editorial | Expressive | Immersive |
|---|---|---|---|
| **Content type** | Articles, discovery, lifestyle | Productivity, utility, dashboards | Media, entertainment, storytelling |
| **User behavior** | Browse / explore | Organize / manage | Watch / experience |
| **Screen density** | High — imagery + text hierarchy | Medium — structured lists and grids | Low — hero moments with depth |
| **Imagery role** | Full-width photography drives layout | Contained thumbnails support content | Full-screen or layered visuals take over |
| **Example apps** | Google News, Pinterest, Airbnb | Google Tasks, Keep, Clock | YouTube, Spotify, Google TV |

### Thinking-Graph Integration

During the `create` flow, strategy selection works as follows:

1. **Read context** — Load `product-marketing-context` to understand product category, competitive landscape, and target persona.
2. **Evaluate signals** — Score each strategy against the criteria table above using content type, expected user behavior, and imagery availability.
3. **Emit decision node** — Write a `visual-strategy-decision` node to the thinking-graph with the chosen strategy, rationale, and any per-screen overrides.
4. **Persist to vault** — Store `{ strategy: "editorial" | "expressive" | "immersive" }` in the Obsidian vault under the project's knowledge folder so future sessions inherit the decision.

If the product straddles two strategies (e.g., a content app with a heavy management flow), choose the dominant strategy for shell-level chrome (NavigationBar, TopAppBar) and record per-screen overrides in the decision node.

Every strategy decision should also record:
- what remains stock M3 because it already solves the problem well
- which two competitor apps the product should **not** resemble too closely
- whether the first shipped pass is restrained or expressive

---

## 2. Dynamic Color vs Custom Palette

Material You's Dynamic Color extracts a palette from the user's wallpaper. Branded Color overrides the extracted palette with fixed seeds. Choose before writing a single `Color()`.

| Signal | Dynamic Color (Material You) | Custom Branded Palette |
|---|---|---|
| **Product type** | Utility, tools, system-adjacent | Consumer product with strong brand |
| **Brand strength** | Low — product defers to user preference | High — color is part of the brand identity |
| **Persona** | Power users, personalization-focused | Broad audience, brand-recall matters |
| **Imagery** | Neutral or user-generated | Curated, color-coordinated photography |
| **Example apps** | Calculator, Clock, Files | Netflix, Duolingo, Robinhood |

### Decision rule

Use Dynamic Color when the product is closer to a system tool and user personalization improves perceived quality. Use a Custom Palette when the product has a visual identity that must survive across any wallpaper. A wellness or finance app almost always uses Custom Palette — the brand color must be consistent on device.

Mixed approach: seed `dynamicColorScheme()` but clamp `primary` and `secondary` to brand-approved hues. Only do this if you have a designer validating the output range.

Color implementation details live in `premium-material3-theme.md`.

---

## 3. Shape System

M3 defines a six-step shape scale. Apply shapes to reinforce hierarchy and brand character — not to decorate.

| Token | Corner radius | Typical use |
|---|---|---|
| `ShapeKeyTokens.CornerNone` | 0 dp | Full-bleed images, banners that span screen width |
| `ShapeKeyTokens.CornerExtraSmall` | 4 dp | Chips, badges, small indicators |
| `ShapeKeyTokens.CornerSmall` | 8 dp | Text fields, list item containers, narrow cards |
| `ShapeKeyTokens.CornerMedium` | 12 dp | Cards, dialogs, snackbars (M3 default for Card) |
| `ShapeKeyTokens.CornerLarge` | 16 dp | Bottom sheets, navigation drawers, modal panels |
| `ShapeKeyTokens.CornerExtraLarge` | 28 dp | FABs, large featured cards, top app bars (scrolled) |
| `ShapeKeyTokens.CornerFull` | 50% (pill) | FAB in pill mode, search bars, toggle chips |

### Shape strategy per visual direction

- **Editorial**: Use `CornerMedium` (12 dp) for cards. Keep imagery containers `CornerNone` or `CornerSmall` to preserve photo crops. Pill search bars reinforce the open, browse feel.
- **Expressive**: Prefer `CornerSmall`–`CornerMedium` throughout. Consistency matters more than character — users are scanning structured data.
- **Immersive**: `CornerNone` or `CornerExtraLarge` polarization. Full-bleed hero images need no corner clip. Floated action surfaces use large or full radius to float above content.

Override shape tokens at the `MaterialTheme` level via `MaterialTheme.shapes`. Avoid per-component `shape =` overrides unless a single component genuinely needs an exception — inconsistency across the shape scale reads as low polish.

---

## 4. Elevation and Shadow System

M3 separates two elevation concepts that were merged in M2.

### Tonal Elevation

Tonal elevation applies a color overlay blended from `surfaceTint` (usually `primary`). It is the **primary** way to distinguish surface layers in M3.

| Level | dp | Typical component |
|---|---|---|
| 0 | 0 dp | Background, base surfaces |
| 1 | 1 dp | Cards at rest, navigation rail |
| 2 | 3 dp | FAB at rest, filled cards |
| 3 | 6 dp | Bottom app bar, navigation bar |
| 4 | 8 dp | Top app bar (scrolled) |
| 5 | 12 dp | Modal bottom sheet, dialogs |

### Shadow Elevation

Shadow elevation draws a physical drop shadow. Use it **only** when the surface must feel physically lifted — modals, bottom sheets, floating action elements.

- **Do not stack** tonal and shadow elevation at the same level; it reads as visual noise.
- Components that float above the primary content layer (FAB, modal bottom sheet, tooltip) may carry both, but keep shadow `elevation` at 4 dp or below for most cases.

### Strategy guidance

- **Editorial**: Flatten card elevation. Use `Elevation.Level1` for cards to keep focus on imagery. Reserve `Level3+` for modals.
- **Expressive**: Let M3 defaults handle elevation — they are calibrated for productivity density. Don't add extra shadow to feel "premium."
- **Immersive**: Suppress tonal elevation on immersive surfaces (set `LocalAbsoluteTonalElevation` to 0 in full-screen destinations). Only the UI chrome layer (controls, scrubbers) should be elevated.

---

## 5. Motion Emphasis

M3 ships four canonical transitions. Pick one per interaction type and use it consistently — mixing all four in a single app is a reliability signal problem, not a design feature.

| Pattern | When to use | M3 component |
|---|---|---|
| **Shared axis** | Navigating through a hierarchy or sequence with a clear direction | `SharedAxisTransition` (X for tabs, Y for drill-down, Z for depth push) |
| **Container transform** | Opening an element that expands from a specific origin (card → detail) | `MaterialContainerTransform` |
| **Fade through** | Switching between unrelated destinations (bottom nav tabs, unrelated content) | `MaterialFadeThrough` |
| **Fade** | Elements appearing/disappearing without a relationship to another element | `MaterialFade` |

### Motion per visual strategy

- **Editorial**: Container transform (card → article detail) + Fade through (tab switches). Hero image should be the anchor for the container transform.
- **Expressive**: Shared axis Y (list → detail drill-down) + Fade (modals and dialogs). Keep durations short — 250–300 ms. Users are task-focused.
- **Immersive**: Fade through between major sections. Reserve container transform only for a single high-value moment (poster → player). Avoid Shared axis; it reads as navigational when the product is experiential.

### Motion restraint rule

If you can only afford one motion pattern, use Container transform for the primary action path and Fade everywhere else. Do not implement all four before shipping v1.

Motion implementation details and durations live in `compose-animations.md`.

---

## 6. Typography Scale

M3 defines fifteen type roles across five categories. Map app content to the appropriate role — do not invent ad-hoc text styles.

| Role | Size (default) | Use |
|---|---|---|
| `displayLarge` | 57 sp | Hero moments, splash screens — rarely used |
| `displayMedium` | 45 sp | Section landmarks in editorial layouts |
| `displaySmall` | 36 sp | Large numeric values (finance, fitness stats) |
| `headlineLarge` | 32 sp | Screen titles on editorial or immersive screens |
| `headlineMedium` | 28 sp | Card section headers |
| `headlineSmall` | 24 sp | Modal titles, prominent labels |
| `titleLarge` | 22 sp | Top app bar title (scrolled state) |
| `titleMedium` | 16 sp / medium weight | List section headers |
| `titleSmall` | 14 sp / medium weight | Chip labels, sub-section labels |
| `bodyLarge` | 16 sp | Primary reading text |
| `bodyMedium` | 14 sp | Secondary body copy, form fields |
| `bodySmall` | 12 sp | Supporting captions, metadata |
| `labelLarge` | 14 sp / medium | Button labels, tab labels |
| `labelMedium` | 12 sp | Badge text, overline labels |
| `labelSmall` | 11 sp | Timestamps, fine print |

### Typography strategy per visual direction

- **Editorial**: Use display and headline roles for article headers and category labels. Pair a geometric sans-serif (headline) with a humanist serif or slightly warmer sans (body) for a magazine feel. Scale contrast is what makes editorial read as premium.
- **Expressive**: Constrain to title and body roles for almost everything. Display roles are noise in a productivity context. Use medium weight (not bold) for hierarchy — it reads as confident without shouting.
- **Immersive**: Use `headlineLarge` or `displaySmall` for hero labels over imagery. Switch to `bodyMedium` / `bodySmall` for all supporting metadata — contrast between big and small is the hierarchy. Avoid mixing multiple weights on the same screen.

Custom typeface setup: override `MaterialTheme.typography` at the theme root. See `premium-material3-theme.md` for font setup.

---

## 7. Icon Strategy

### Material Symbols vs Custom Icon Set

| Signal | Material Symbols | Custom icons |
|---|---|---|
| **Navigation icons** | Almost always — they integrate with system expectations | Only if brand identity explicitly requires it |
| **Action icons** | Default to Symbols for standard actions (share, delete, add) | For domain-specific actions with no symbol equivalent |
| **Decorative icons** | Use Symbols filled variants or spot illustrations | For onboarding, empty states, success moments |
| **Brand moment** | Not appropriate | App icon form, paywall art, mascot-style assets |

### Filled vs Outlined

M3's convention: use **filled** icons for selected/active states, **outlined** for unselected/inactive states. Apply this rule consistently to navigation destinations (NavigationBar items, NavigationRail items).

```
Selected tab    → Icon.Filled variant
Unselected tab  → Icon.Outlined variant
Action buttons  → Filled (high emphasis), Outlined (secondary actions)
```

Variable font axes (available in Material Symbols variable font):
- `FILL` — 0 (outlined) to 1 (filled). Animate this on selection.
- `wght` — 100–700. Match to body/label weights in your typography scale.
- `OPSZ` — 20, 24, 40, 48. Use 24 for standard UI, 20 for dense lists, 40+ for decorative use.

Do not mix Material Symbols with a third-party icon library in the same navigation tier. One source of truth for chrome-level icons eliminates style drift.

---

## 8. Per-Screen Strategy Worksheet

Use this worksheet when reviewing screens during the `create` or `audit` flow. Fill it out per screen before writing Compose code.

```
Screen: [name]
Strategy override: [editorial | expressive | immersive | inherit from shell]

Color surface:
  [ ] Stock M3 surface/background   [ ] Custom container color   [ ] Dynamic wallpaper tint

Shape:
  [ ] M3 defaults (CornerMedium)    [ ] Custom: ___dp

Elevation:
  [ ] Tonal only (default)          [ ] Shadow + tonal   [ ] Flat (0)

Typography roles used:
  Primary:   [titleLarge | headlineMedium | ___]
  Secondary: [bodyMedium | titleMedium | ___]
  Supporting:[bodySmall | labelMedium | ___]

Motion:
  Enter:     [container transform | shared axis | fade through | fade | none]
  Exit:      [___]

Icons:
  [ ] Material Symbols only         [ ] Custom icons for: ___

Screens that get stock M3 (no overrides):
  [ ] Settings screen
  [ ] Auth / onboarding forms
  [ ] Permissions dialogs
  [ ] Error states
  [ ] Loading skeletons

Screens that earn custom rendering:
  [ ] Home / feed (editorial hero layout)
  [ ] Detail / content screen (container transform target)
  [ ] Paywall / upgrade moment (expressive brand color)
  [ ] Immersive player / viewer (suppress all elevation)
```

### Stock M3 default rule

If you cannot articulate *why* a screen needs a deviation from M3 defaults in one sentence, it should stay stock. The bar for a custom surface, a non-default shape, or a custom motion is that it meaningfully improves comprehension or brand recall — not that it looks more unique.

Common mistakes to avoid:
- Applying `displayLarge` to a screen with dense body content
- Adding `MaterialContainerTransform` to a settings → sub-settings transition (use shared axis Y)
- Using `CornerExtraLarge` on every card when `CornerMedium` already communicates friendliness
- Mixing tonal and shadow elevation on cards at `Level1`
- Using outlined icons for selected navigation destinations
