# Design Tokens

A platform-neutral token taxonomy for an app's design system, regardless of whether it ships as
SwiftUI, Compose, React Native, or the web. This file defines what a token set must *contain*, what
numeric relationships hold between steps, and how to check a set for missing pieces. It contains no
platform syntax — the platform files translate these names and numbers into `Color`/`TextStyle`/CSS custom
properties. The reason tokens matter at all: an app that reads as AI-built almost always fails here
first, using arbitrary padding, one weight of one font, one radius everywhere, and a gray-on-white
palette with a single accent.

---

## 1. Token Set Completeness

A token set is complete when all seven categories below are defined, in both light and dark, with
no gaps. An audit that finds a missing category should treat it as blocking, not cosmetic.

| Category | Minimum distinct tokens | Must define per theme |
|---|---|---|
| Color | 16 base roles + one content pair per accent/semantic role | light and dark, hand-tuned separately |
| Spacing | 8 steps on a single grid | shared across themes |
| Typography | 10 styles, each carrying size + weight + line height + letter spacing | shared |
| Elevation | 5 ordinal levels, each with a shadow spec AND a surface-tint delta | separate values per theme |
| Radius | 6 steps plus a `full` pill token | shared |
| Motion | 4 durations + 4 easing curves + 3 spring presets | shared |
| Layer/z-order | named layers for content, chrome, overlay, modal, toast | shared |

Rule: no component may reference a raw value. If a component file contains a hex string, a bare
pixel number, or a duration literal, the token layer has been bypassed and the design will drift.

---

## 2. Color

### 2.1 Three-tier architecture

1. **Primitive** — raw values (`palette.blue.60`). Never referenced by a component. Exists so the
   semantic layer has something to point at.
2. **Semantic** — intent-named (`color.accent.primary`, `color.status.error`). This is the layer
   components use.
3. **Component** — scoped overrides (`color.card.surface`, `color.input.border`). Only create one
   when a component genuinely diverges from the semantic value; otherwise it is noise.

### 2.2 Required roles

**Surfaces (4).** `background`, `background.secondary`, `surface`, `surface.variant`.
Four steps is the minimum that supports page / section / card / nested-card without inventing
values at call sites. Do not add a fifth without a reason — more surface steps produce mush.

**Content (2 base + one per accent).** `content` (primary text), `content.secondary`
(supporting text and disabled-adjacent states), plus `content.on.<role>` for every accent and
semantic role. A palette that defines `accent.primary` without `content.on.primary` guarantees a
contrast failure the first time a button is themed.

**Accents (3).** `accent.primary`, `accent.secondary`, `accent.tertiary`. Three is the working
number: primary drives action, secondary carries a second interaction class, tertiary provides a
non-competing highlight. One accent on gray is a very recognizable AI-slop signature.

**Semantic status (4).** `status.success`, `status.warning`, `status.error`, `status.info`. Each
needs its own `content.on.*`. Status colors are not accents and must not be reused for branding.

**Lines (3).** `border`, `border.focus`, `divider`. `border.focus` must be distinguishable from
`border` at a glance, not a 5% tint of it.

Total floor: 16 base roles. With `content.on.*` pairs for 3 accents plus 4 status roles, a complete
set is roughly 23 tokens per theme.

### 2.3 Contrast thresholds (checkable)

| Pair | Minimum | Preferred |
|---|---|---|
| `content` on `background` / `surface` | 4.5:1 | 7:1 |
| `content.secondary` on its surface | 4.5:1 (it is still body text) | 7:1 |
| Text at or above 24px, or 18.66px bold | 3:1 | 4.5:1 |
| `content.on.<role>` on that role's fill | 4.5:1 | 7:1 |
| `border.focus` against adjacent surface | 3:1 | 4.5:1 |
| Any non-text control boundary | 3:1 | — |

`content.secondary` is the most common failure. A mid-gray that looks tasteful on white is often
3.1:1 and fails outright.

### 2.4 Light and dark are separate designs

Dark is hand-tuned, never an inversion. Two rules survive across platforms:

- Accent hues **lighten and desaturate slightly** in dark. A primary that is a mid-blue in light
  should move up roughly one lightness step in dark (the canonical iOS pair moves `006FFD` to
  `0A84FF`; the same relationship holds for any hue).
- Dark surfaces separate by **lightness step, not by shadow**. Where light mode uses
  `surface` = white on `background` = near-white plus a shadow, dark mode uses a genuinely lighter
  surface value. A dark theme whose surface equals its background is invisible depth.

Every role defined in light must exist in dark. A theme with 23 light tokens and 19 dark tokens is
incomplete, and the four missing ones will fall back to something unbranded.

---

## 3. Spacing

A single 8-unit grid, with 2 and 4 available as an optical sub-grid only.

| Token | Value | Intended use |
|---|---|---|
| `space.xxs` | 2 | optical nudge only (icon-to-label baseline correction) |
| `space.xs` | 4 | tight intra-component gaps |
| `space.sm` | 8 | grid base |
| `space.md` | 12 | control padding |
| `space.lg` | 16 | most common — default component padding and list gaps |
| `space.xl` | 24 | between groups |
| `space.xxl` | 32 | between sections |
| `space.xxxl` | 48 | screen-level breathing room, hero padding |

Also expose a `grid(n) = 8 * n` escape for layout math that legitimately needs a multiple beyond 48,
so `n` starts at 7 (56). It is not a way to add steps inside the scale: 40 is off the scale.

**Why 8.** It divides cleanly at every common device scale factor (1x, 1.5x, 2x, 3x), so no token
lands on a half-pixel; and it produces a scale coarse enough that adjacent steps are visibly
different, which is what makes spacing read as intentional rather than accidental.

**Rhythm rules (checkable):**
- Adjacent hierarchy levels must differ by at least 1.5x. If card padding, section gap, and screen
  margin are all 16, the screen reads uniform and templated.
- A screen should use at least four distinct spacing tokens. Fewer means everything is being
  padded the same way.
- Vertical space between two elements expresses their relationship. Related items get `xs`/`sm`;
  a group boundary gets `xl` or more. Uniform gaps destroy grouping information faster than any
  color mistake.

---

## 4. Typography

### 4.1 The scale

| Token | Size | Weight | Line height | Line-height ratio | Letter spacing |
|---|---|---|---|---|---|
| `type.display.lg` | 57 | bold (700) | 64 | 1.12 | -0.25 |
| `type.display.md` | 45 | bold (700) | 52 | 1.16 | 0 |
| `type.heading.1` | 32 | bold (700) | 40 | 1.25 | 0 |
| `type.heading.2` | 28 | semibold (600) | 36 | 1.29 | 0 |
| `type.heading.3` | 24 | semibold (600) | 32 | 1.33 | 0 |
| `type.body.lg` | 18 | regular (400) | 28 | 1.56 | 0 |
| `type.body.md` | 16 | regular (400) | 24 | 1.50 | 0 |
| `type.body.sm` | 14 | regular (400) | 20 | 1.43 | 0 |
| `type.caption` | 12 | regular (400) | 16 | 1.33 | +0.4 |
| `type.label` | 14 | semibold (600) | 20 | 1.43 | +0.1 |

Ten styles is the complete set. `type.label` exists separately from `type.body.sm` because buttons
and form labels need weight and tracking that body text must not have.

### 4.2 Relationship rules (checkable)

- **Step contrast:** consecutive sizes differ by at least 1.125x. Below that, the two steps read as
  a rendering inconsistency rather than a hierarchy level. The scale above ranges from 1.125x
  (18 to 16) to 1.41x (45 to 32).
- **Hierarchy depth:** the largest text on a screen should be at least 2.5x body, and 3.5x on
  impact screens (57 / 16 = 3.56). Dense utility screens may go down to 2x. If the largest text on the screen is under 2x body, the screen reads flat, and
  no amount of color or shadow will fix it.
- **Line height falls as size rises:** display at or below 1.2, headings 1.25 to 1.35, body 1.40 to
  1.60, caption 1.30 to 1.35. Body set at 1.2 is the classic tell of a scale generated without
  reading it.
- **Tracking follows size:** negative above 40, zero from 16 to 40, positive below 14. All-caps
  labels always take positive tracking of at least +0.5.
- **Weights shipped:** at most three per family, and at least two. One weight is a template; five
  is a font-loading bill.
- **Fonts shipped:** one or two families maximum. If two, they must have a stated pairing role
  (display versus body / text versus mono), not just "a second font".
- The system default font is never the chosen font. It may only be the fallback.

Responsive systems may express size as a fluid clamp between two of these steps, but the clamp
endpoints must be scale steps, not arbitrary values.

---

## 5. Elevation

Five ordinal levels. Elevation is a *level*, not a shadow; a surface picks a level and inherits
everything.

| Level | Shadow opacity | Blur | Y offset | X | Intended layer |
|---|---|---|---|---|---|
| `elevation.1` | 0.08 | 4 | 2 | 0 | resting cards, list rows with separation |
| `elevation.2` | 0.12 | 8 | 4 | 0 | raised cards, hovered/pressed resting elements |
| `elevation.3` | 0.16 | 12 | 8 | 0 | sticky chrome |
| `elevation.4` | 0.20 | 16 | 12 | 0 | floating actions, popovers, menus |
| `elevation.5` | 0.24 | 24 | 16 | 0 | sheets, dialogs, full overlays |

Each level must also define a **surface-tint delta** — how much the surface lightens (dark) or
picks up tone (light) at that level. Shadows carry almost no information on dark backgrounds; the
tint is what communicates depth there. A level defined only as a shadow is half a token. Define
both, then apply one per surface: tint for content and chrome, shadow for floating and modal layers.

**Rules (checkable):**
- At most three distinct levels visible on one screen. Four or more and depth stops meaning
  anything.
- Levels 4 and 5 are reserved for genuinely overlaid layers. A card at level 5 is a mistake.
- No component may define an ad-hoc shadow. If a surface needs a shadow not in the set, the set is
  wrong — fix the set.
- Nesting must not stack elevation: a level-2 card inside a level-2 card is the card-spam
  antipattern. Nested content drops to level 0 and separates with a border or spacing instead.

---

## 6. Radius

Seven steps, one of which is the pill.

| Token | Compact baseline | Soft baseline | Use |
|---|---|---|---|
| `radius.none` | 0 | 0 | full-bleed media, table cells |
| `radius.sm` | 4 | 6 | chips, tags, small inputs |
| `radius.md` | 8 | 10 | buttons, inputs |
| `radius.lg` | 12 | 16 | cards |
| `radius.xl` | 16 | 24 | sheets, large containers |
| `radius.xxl` | 24 | 32 | hero surfaces, modal shells |
| `radius.full` | 9999 | 9999 | pills, avatars, toggles |

Two baselines are given because platform conventions differ (the compact column matches the iOS and
web-default lineage, the soft column the Material 3 lineage). Pick one column for the whole
product and stay in it. Mixing columns is what produces the "some corners look wrong" feeling.

**Rules (checkable):**
- Define the full set, but use two or three in the product, each bound to a role; the pill counts as
  one, and concentric inner radii do not count. A single radius everywhere reads as a
  component-library default.
- **Concentric corners:** a nested surface's radius equals the outer radius minus the padding
  between them. A 16-radius card with 8 padding holds an 8-radius child. Equal inner and outer
  radii always look wrong at the corner.
- `radius.full` is for genuinely pill-shaped elements only. A 999 radius on a wide rectangle is not
  a design decision.

---

## 7. Motion

### 7.1 Duration

| Token | Duration | Use |
|---|---|---|
| `motion.instant` | 100ms | press feedback, color and opacity swaps |
| `motion.fast` | 200ms | small element enter/exit, disclosure, tooltip (150ms is acceptable for pure opacity or color changes) |
| `motion.standard` | 300ms | the default — screen content transitions, sheet presentation |
| `motion.slow` | 500ms | full-screen or hero transitions only |

Nothing routine exceeds 500ms. If a transition needs longer, it is a choreographed sequence of
these durations, not one long tween.

### 7.2 Easing

| Token | Curve | Use |
|---|---|---|
| `ease.standard` | cubic-bezier(0.4, 0, 0.2, 1) | anything moving within the screen |
| `ease.in` | cubic-bezier(0.4, 0, 1, 1) | elements leaving |
| `ease.out` | cubic-bezier(0, 0, 0.2, 1) | elements entering |
| `ease.spring` | cubic-bezier(0.34, 1.56, 0.64, 1) | a single overshoot moment, used sparingly |

Linear is only ever correct for continuous indeterminate loops (a spinner, a shimmer sweep).

### 7.3 Spring presets

Springs are parameterized differently per platform, so the token carries *character*, and the
platform file maps it. Do not claim exactness across the two parameterizations.

| Token | Character | Response/damping form | Stiffness/damping-ratio form |
|---|---|---|---|
| `spring.smooth` | settles, no visible bounce | response 0.4, damping fraction 0.8 | stiffness 200-300, damping ratio 0.8-0.9 |
| `spring.lively` | slight overshoot | response 0.5, damping fraction 0.6 | stiffness 300-400, damping ratio 0.6-0.7 |
| `spring.bouncy` | pronounced bounce, rare | response 0.6, damping fraction 0.4 | stiffness 400+, damping ratio 0.4-0.5 |

Guidance carried from both lineages: damping ratio 0.6 to 0.8 reads playful, 0.9 to 1.0 reads
professional; stiffness 100 to 300 reads smooth, 400 and above reads snappy. Press feedback scales
to 0.97, never below 0.95.

**Rules (checkable):**
- One motion vocabulary per product: pick two or three of these presets and repeat them. A product
  using every preset has no motion identity.
- Every motion token must have a reduced-motion path that resolves to an opacity change or to no
  animation. This is a completeness requirement, not an accessibility afterthought.
- Motion animates transform, opacity, and clip only. Animating size, layout, or type metrics is
  both a performance and a quality problem.

---

## 8. Naming Conventions

Names must survive translation to a Swift enum, a Kotlin theme object, and a CSS custom property
without editing.

Shape: `category.role.variant.state` — lowercase, dot-separated in the neutral layer. Platforms may
flatten to camelCase, PascalCase, or kebab-case; the segments must stay in the same order.

- **Name the intent, never the value.** `color.accent.primary`, not `color.blue`. `space.lg`, not
  `space.16`. Value-named tokens become lies the first time the theme changes.
- **Content-on-fill pairs read `content.on.<role>`.** This maps to `onPrimary` on one platform and
  `--color-primary-foreground` on another; both derive mechanically from the neutral name.
- **Scales use t-shirt sizes** (`xxs, xs, sm, md, lg, xl, xxl, xxxl`) where the scale is
  perceptual, and **integers** (`elevation.1 … elevation.5`) where the scale is ordinal and must be
  compared numerically. Do not mix the two within one category.
- **No platform words in the neutral layer:** no `dp`, `pt`, `rem`, `sp`, no `NSColor`, no
  `Modifier`. Numbers are unitless in this file; platform files attach the unit.
- **No component-library names:** a token called `card` is fine; one called `daisy-card` or
  `m3-surface-container-high` has leaked an implementation into the shared layer.
- **Themes vary values, never names.** Light, dark, and every brand preset expose an identical key
  set. Any consumer that has to check which theme is active in order to know a token exists is
  proof the sets diverged.

---

## 9. Audit Checklist

Run this directly against a token file.

- [ ] All seven categories from section 1 exist
- [ ] Light and dark expose identical key sets, with no missing role
- [ ] Every accent and status role has a matching `content.on.*`
- [ ] Three accents defined, not one
- [ ] `content.secondary` passes 4.5:1 on every surface it is used on
- [ ] `border.focus` is visually distinct from `border`, at 3:1 or better
- [ ] Spacing resolves to the 8 grid; no arbitrary values in components
- [ ] Type scale has 10 styles and every consecutive pair differs by 1.125x or more
- [ ] Largest text is at least 2.5x body (3.5x on impact screens, 2x floor on dense utility screens)
- [ ] At most three font weights, at most two families, neither the system default
- [ ] Five elevation levels, each with both a shadow spec and a surface-tint delta
- [ ] No component defines an ad-hoc shadow
- [ ] Two or three radii in active use, each bound to a role; nested radii are concentric
- [ ] Four durations, four easing curves, three spring presets, all named
- [ ] Every motion token has a reduced-motion resolution
- [ ] No hex, no raw pixel value, and no duration literal appears in any component file
