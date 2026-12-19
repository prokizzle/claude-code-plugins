# Web — Tailwind v4, DaisyUI 5, Motion

**Check the stack first.** The syntax here assumes Tailwind v4 with DaisyUI 5. On any other stack, do
not install these: keep the project's own libraries, carry the thresholds over to its tokens, and use
sections 5 and 7, which apply to any web page. Skip DaisyUI items when the project does not use it.

How the core files (`references/design-principles.md`, `references/tokens.md`,
`references/strategies.md`, `references/depth-and-motion.md`) are expressed with Tailwind CSS v4, DaisyUI 5, and Motion
(`motion/react`, formerly Framer Motion). The core files hold the judgement; this file holds the
translation and the places where the web either cannot express a core rule or actively fights it.
The dominant risk on this stack is not that the tokens are wrong — it is that DaisyUI's defaults are
good enough to ship, and a screen that ships them looks like every other screen that did. Most of this file is about not doing that.

Bare numbers in the core are px at 1x. Root font size is assumed 16px, so `16 → 1rem`.

## 1. Layer contract

| Layer | Owns | Never owns |
|---|---|---|
| Tailwind v4 `@theme` | The token set. Every color, size, radius, shadow, easing. | Component structure |
| DaisyUI 5 theme block | Component-level wiring of those tokens (`btn`, `card`, `input`) | Taste, palette, radius policy |
| Tailwind UI / Headless UI refs | Structural blueprints for complex widgets | Visual identity |
| Motion | Transitions, shared-element continuity, reduced-motion routing | Layout, hover/focus styling |
| Product CSS | Composition, rhythm, one signature device | Raw values (see `design-principles.md` §13) |

Everything below `@theme` reads tokens. A hex literal, a `p-[13px]`, or a `duration-[420ms]` in a
component is the token layer being bypassed.


## 2. Color

DaisyUI 5's variable names are the target; core role names are the source. Disable the built-in
themes and author one theme per mode.

```css
@import "tailwindcss";
@plugin "daisyui" { themes: false; }

@plugin "daisyui/theme" {
  name: "product"; default: true; color-scheme: light;
  --color-base-100: …;   /* core surface            */
  --color-base-200: …;   /* core background        */
  --color-base-300: …;   /* core background.secondary */
  --color-base-content: …;          /* core content */
  --color-primary: …;  --color-primary-content: …;   /* accent.primary + content.on.primary */
  --color-secondary: …; --color-secondary-content: …;/* accent.secondary */
  --color-accent: …;   --color-accent-content: …;    /* accent.TERTIARY — see naming trap */
  --color-info: …; --color-success: …; --color-warning: …; --color-error: …;  /* + *-content */
  --radius-selector: 9999px;  /* badges, toggles, checkboxes → radius.full   */
  --radius-field: 0.5rem;     /* buttons, inputs, tabs      → radius.md (8)  */
  --radius-box: 0.75rem;      /* cards, modals, alerts      → radius.lg (12) */
  --border: 1px;
  --depth: 0;                 /* MANDATORY — see §4 */
  --noise: 0;                 /* MANDATORY — see §4 */
}
```

Three gaps where DaisyUI cannot carry a core role. Declare these in `@theme` and use them directly:

- **`content.secondary`.** DaisyUI has no token for it, and the community answer is
  `text-base-content/60`. At 60% opacity a compliant `base-content` lands near 3:1 and **fails the
  4.5:1 body-text floor**. Define `--color-content-secondary` as a real, contrast-tested color and
  ban the opacity idiom outright.
- **`surface.variant`.** DaisyUI ships three base steps; the core wants four
  (page / section / card / nested card). Add `--color-surface-variant`.
- **`border`, `border.focus`, `divider`.** DaisyUI reuses `base-300` for borders. Declare all three
  separately; `border.focus` must clear 3:1 against the adjacent surface, which `base-300` will not.

**Naming trap:** DaisyUI's `accent` is the core's *tertiary* accent, and DaisyUI's `neutral` is a
dark chip fill, not a surface. Do not read either name literally.

**Dark mode.** Author a second `@plugin "daisyui/theme"` block with `prefersdark: true` and
hand-tuned values — not an inversion (`tokens.md` §2.4). Both themes expose an identical key set.

**Switching mechanism.** DaisyUI switches on `[data-theme]`; Tailwind's `dark:` variant switches on
`.dark` or `prefers-color-scheme`. Two mechanisms means two sources of truth. Pick `data-theme` and
point Tailwind at it:

```css
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
```

Set `data-theme` on `<html>` from a render-blocking inline script (or `next-themes`) before first
paint, or the page flashes the wrong theme — a web-only defect with no native analogue.

## 3. Spacing, type, radius, elevation, motion in `@theme`

**Spacing.** Tailwind v4 derives the whole scale from `--spacing` (default `0.25rem`). Do **not**
change it to `0.5rem` to force an 8pt grid — every pasted Tailwind UI reference silently doubles.
Keep `0.25rem` and enforce the grid as an allowlist instead:

| Core token | 2 | 4 | 8 | 12 | 16 | 24 | 32 | 48 |
|---|---|---|---|---|---|---|---|---|
| Tailwind step | `0.5` | `1` | `2` | `3` | `4` | `6` | `8` | `12` |

Larger multiples from the core's `grid(n)` are the even steps from `14` (56px) up: `14`, `16`, `20`, `24`. Use
them for page-level layout, not inside components. Everything else fails the audit: odd steps from
`5` up, `10` (40px, between two steps), the half steps `1.5`, `2.5` and `3.5`, and every `[...]`
arbitrary value.

**Type.** Tailwind v4 attaches line-height, tracking, and weight to a size token via `--*--*`
modifiers, so one utility carries a whole style — which is what makes `tokens.md` §4 enforceable.

```css
@theme {
  --text-display-lg: 3.5625rem; --text-display-lg--line-height: 1.12;
  --text-display-lg--letter-spacing: -0.004em; --text-display-lg--font-weight: 700;
  --text-heading-1: 2rem;   --text-heading-1--line-height: 1.25; --text-heading-1--font-weight: 700;
  --text-body-md: 1rem;     --text-body-md--line-height: 1.5;   --text-body-md--font-weight: 400;
  --text-caption: 0.75rem;  --text-caption--line-height: 1.33;  --text-caption--letter-spacing: 0.033em;
  /* …display-md 2.8125, heading-2 1.75, heading-3 1.5, body-lg 1.125, body-sm/label 0.875 */
}
```

Fluid sizes are allowed only as a clamp between two scale steps:
`clamp(2rem, 1.2rem + 4vw, 3.5625rem)` interpolates heading-1 → display-lg. Arbitrary endpoints are
not.

Web-specific: `--font-sans` defaults to `ui-sans-serif, system-ui`. Leaving it is shipping the
platform default font, which `tokens.md` §4.2 forbids. Self-host (`next/font`, or `@font-face` with
`font-display: swap` and a `size-adjust` fallback) — a swap-driven reflow counts against CLS.
Constrain measure with `max-w-[65ch]`; full-width paragraphs on a 1440px viewport are a bug, not a
breakpoint you forgot.

**Radius.** DaisyUI's three slots map exactly onto the core's "at most three, each bound to a role."
Add `--radius-sm` or `--radius-xxl` in `@theme` only when one replaces a slot you do not use, so the
product still shows three at most.
Concentric nesting: an inner surface inside `--radius-box` with `p-2` padding takes
`rounded-[calc(var(--radius-box)_-_var(--spacing)*2)]`.

**Elevation.** Name the five levels so they are greppable and cannot collide with Tailwind's
defaults:

```css
@theme {
  --shadow-e1: 0 2px 4px  var(--shadow-hue-08);
  --shadow-e2: 0 4px 8px  var(--shadow-hue-12);
  --shadow-e3: 0 8px 12px var(--shadow-hue-16);
  --shadow-e4: 0 12px 16px var(--shadow-hue-20);
  --shadow-e5: 0 16px 24px var(--shadow-hue-24);
}
```

`--shadow-hue-*` is the palette's darkest neutral at the core's opacity, never `black/*`. X offset is
0 at every level. In dark mode, drop each opacity to 0.4x and express depth as a lighter
`base-100` — pair every `shadow-e*` with the tonal step from `depth-and-motion.md` §2 and never
apply both at the same level. Using `shadow-sm/md/lg/xl` anywhere is an ad-hoc shadow.

**Motion.** `--ease-standard: cubic-bezier(0.4,0,0.2,1)`, `--ease-in`, `--ease-out`,
`--ease-spring: cubic-bezier(0.34,1.56,0.64,1)` in `@theme` become `ease-standard` etc. Durations
are the four-value allowlist `duration-100 | 200 | 300 | 500`; the asymmetric exit ladder is
`75 | 150 | 200 | 350` (0.7x, rounded to the scale). Any other `duration-*` fails the audit.

## 4. Not looking like DaisyUI

This is the section that earns the file. Each item is a specific, greppable tell.

1. **`--depth` and `--noise`.** DaisyUI 5's built-in finish: a depth effect and a noise texture on
   components. The stock light theme ships `--depth: 1`, so it is a recognizable look. Set both to
   `0`. Depth comes from `shadow-e*` and the layer model.
2. **Built-in theme names.** `themes: light --default, dark --prefersdark` — or worse, `cupcake`,
   `synthwave`, `dracula`, `corporate` — means the palette was never chosen. `themes: false`.
3. **The default radius trio.** The stock light theme ships `--radius-selector` and
   `--radius-box` both at `0.5rem`, with `--radius-field` at `0.25rem`. Keeping them is keeping the
   library's look. Give the three slots three different values bound to their roles.
4. **`card bg-base-100 shadow-xl`.** The canonical DaisyUI card, and `shadow-xl` is not on the
   elevation ladder. A resting card is `shadow-e1`, or tonal with no shadow at all.
5. **The `hero` / `hero-content` classes.** They are literally the stock centered hero from
   `design-principles.md` §3. Do not use them. Compose the one dominant layout idea by hand.
6. **`text-base-content/60`.** Contrast failure dressed as a design token. See §2.
7. **`stats` / `stat` / `stat-value`.** Fake sophistication (`design-principles.md` §10). Allowed only when
   the product's core object genuinely is a metric.
8. **Using all three accents because all three exist.** `btn-primary`, `btn-secondary`, and
   `btn-accent` on one screen means color carries no information. One primary action per screen.
9. **Kit components used because they are free.** `timeline`, `steps`, `chat`, `diff`, `carousel`,
   `divider` — each needs the one-sentence justification the core demands of any pattern.
10. **Badge overload.** `badge badge-*` scattered as decoration is the web form of emoji.

Tailwind UI references carry the same warning: they are structure, not identity. Adapting one means
deleting the sections the product has no job for, and re-theming what remains.


## 5. Six states, in CSS

`design-principles.md` §6 requires rest, hover, focus, active, disabled, loading on every interactive
element. Web specifics:

- **Hover.** Tailwind v4 already emits `hover:` inside `@media (hover: hover)`, so a hover style does
  not stick to a tapped element. Hand-written CSS must add that guard itself.
- **Focus.** `focus-visible:` only, never `focus:` for the ring. `outline: none` without an
  equivalent replacement is a defect, not a style. Use `focus-visible:outline-2
  focus-visible:outline-offset-2` against `border.focus`.
- **Active.** `:active` fires on touch and is the *only* feedback a touch user gets. Never rely on
  hover to carry press. `active:scale-[0.97]` matches the core press value.
- **Disabled.** Style `:disabled` *and* `[aria-disabled="true"]`; a disabled-looking `<div>` with no
  attribute is unreachable to assistive tech.
- **Loading.** DaisyUI's `loading loading-spinner` is correct only when the result shape is unknown.
  Where the shape is known, ship a skeleton (§7).


## 6. Motion (`motion/react`)

Mount `<MotionConfig reducedMotion="user">` once at the app root. That single prop routes every
Motion animation through the OS preference and satisfies the largest part of
`depth-and-motion.md` §5. It does **not** cover CSS transitions or `animate-*` utilities — those
still need `@media (prefers-reduced-motion: reduce)`.

- **Springs.** Motion takes `stiffness`/`damping` (absolute, mass 1), not response/damping fraction.
  Equivalents for the three core presets: smooth `{stiffness: 300, damping: 28}`, lively
  `{stiffness: 350, damping: 22}`, bouncy `{stiffness: 400, damping: 16}`. Motion also accepts
  `{type:"spring", duration, bounce}`, which maps more directly to the core's character axis.
- **Press.** `whileTap={{ scale: 0.97 }}` with the smooth spring. `whileHover` is pointer-driven and
  will not fire on touch, which is the correct behavior.
- **Continuity.** `layoutId` on the source and destination elements is the container-transform /
  shared-element pattern — the one motion that changes comprehension rather than mood. Budget of two
  transition patterns total: this one, plus a fade for everything else.
- **Stagger cap.** Motion's `staggerChildren` has no cap, and the core requires one (50ms, 8 items).
  Motion cannot express that declaratively — compute it:
  `delay: Math.min(index, 7) * 0.05`.
- **Layout animation.** `layout` is the only sanctioned way to animate a size change; it runs a
  transform-based FLIP rather than a layout pass. It distorts border-radius and text mid-transition,
  so keep it on containers, not type.
- **Scroll.** One scroll-linked effect per screen, from a single `useScroll` value. Native
  `animation-timeline: scroll()` is cheaper but not yet safe cross-browser — treat it as
  progressive enhancement over the `useScroll` path.


## 7. Web-only failure modes the core does not cover

- **CLS.** No native analogue. Skeletons reserve the exact final box, images carry `width`/`height`
  or `aspect-ratio`, fonts need metric-matched fallbacks. Target < 0.1. The core's "skeleton within
  10% of final height" is a CLS requirement here, not a polish note.
- **Skeleton shimmer.** Animate `transform: translateX` on a masked overlay, or oscillate opacity
  0.4→0.8 over 1.2–1.5s. Never animate `background-position` on a large gradient.
- **Horizontal overflow.** Wide tables, code blocks, and diagrams scroll inside their own
  `overflow-x: auto` container. The page body never scrolls horizontally at 320px.
- **Backdrop blur.** The most expensive thing on the page, with no native adaptive material to fall
  back on. Two translucent surfaces per screen maximum, each with a 0.08–0.12 hairline border.
- **Container queries.** `@container` expresses "this component is narrow" where breakpoints only
  express "this viewport is narrow." Prefer it for anything appearing at more than one column width.

## 8. Audit — grep-level checks

Run alongside the core checklists in `design-principles.md` and `tokens.md`.

```bash
# Set SRC to the folder that holds the components. Each count should be zero unless noted.
rg -n  -e '#[0-9a-fA-F]{3,8}\b|rgba?\(' "$SRC"                                   # raw colors
rg -n  -e '\b([pm][trblxyse]?|gap(-[xy])?|space-[xy]|text|duration)-\[' "$SRC"   # arbitrary values
# off-grid: any step that is not 0, 0.5, 1, 2, 3, 4, 6, 8, 12 or an even step from 14 up
rg -nP -e '(?<![\w-])-?([pm][trblxyse]?|gap(-[xy])?|space-[xy])-(?!(0|0\.5|1|2|3|4|6|8|12|1[468]|[2-9][02468]|[1-9]\d+[02468])(?![\d.]))\d' "$SRC"
rg -n  -e '\bshadow-(sm|md|lg|xl|2xl)\b' "$SRC"                                  # use shadow-e1..e5
rg -n  -e 'base-content/\d+' "$SRC"                                              # use content-secondary
rg -n  -e '\bhero\b|\bstat(s|-value)?\b|\bbadge-' "$SRC"                         # justify each one
rg -nP -e '--(depth|noise):\s*(?!0\s*;)\S' "$SRC"                                # DaisyUI finish
rg -n  -e 'themes:\s*(light|dark|cupcake|synthwave|corporate|dracula)' "$SRC"    # built-in themes
rg -n  -e 'outline-none' "$SRC"                                                  # each needs a visible focus-visible style
rg -nP -e '\bduration-(?!(?:75|100|150|200|300|350|500)\b)\d+' "$SRC"            # off-ladder
```

- [ ] `--radius-selector`, `--radius-field`, `--radius-box` hold three different values
- [ ] `--font-sans` overridden; font self-hosted with `swap` and a metric-matched fallback
- [ ] Light and dark authored as two theme blocks with identical key sets, switched by `data-theme`
- [ ] `data-theme` applied before first paint (no theme flash)
- [ ] `<MotionConfig reducedMotion="user">` mounted, and CSS transitions guarded by the media query
- [ ] Tab pass never loses the focus ring; every control shows press feedback on touch
- [ ] CLS < 0.1 on the three most important routes, measured, not assumed
- [ ] Body copy constrained to 45–75ch at every breakpoint from 320px to 1440px
