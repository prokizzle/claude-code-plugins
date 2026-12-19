# Depth and Motion

Depth and motion are the two systems most often used as decoration and least often used as
communication. Applied well they answer two questions the user is always asking — "what is on top
of what" and "where did that come from" — and they answer them without a word of copy. Applied
badly they are the loudest AI-built tell in the product: a shadow on every surface, a spring on
every tap, four transition styles in one flow. This file defines the elevation scale, the layer
model, the motion timing tokens, what is allowed to animate, and what has to happen when the user
asks for reduced motion. It is platform-neutral; the platform files carry the syntax.

Units are bare numbers: read as pt (iOS), dp (Android), or px at 1x (web). Durations are ms.

---

## 1. The Layer Model

Depth is a hierarchy of six layers (0 to 5), not a continuous space. Every element belongs to exactly one.
If you cannot name an element's layer, it does not need a shadow.

| Layer | Contains | Elevation | Dismissible by |
|---|---|---|---|
| 0 — Canvas | Page background, scroll surfaces | none | n/a |
| 1 — Content | Cards, list rows, tiles, inputs | Level 1 | n/a |
| 2 — Raised | Pressed or selected content, dragged items | Level 2 | n/a |
| 3 — Chrome | Nav bars, tab bars, toolbars, sticky headers | Level 3 | n/a |
| 4 — Floating | FABs, snackbars, tooltips, popovers | Level 4 | tap-away |
| 5 — Modal | Sheets, dialogs, full-screen overlays | Level 5 | scrim tap, swipe, escape |

**The one-jump rule.** Adjacent stacked surfaces differ by exactly one level. A card at Level 1
containing a nested card at Level 3 is a nesting problem, not a depth problem — flatten the inner
one to zero and separate with spacing or a hairline instead.

**Scrims, not shadows, for modality.** Anything at Layer 5 dims everything beneath it. Scrim
opacity 0.32-0.40 on light backgrounds, 0.48-0.60 on dark. A modal without a scrim reads as a
floating card and users try to interact behind it.

---

## 2. Elevation Scale

Five levels. These are the exact values; do not invent a sixth or interpolate.

| Level | Shadow opacity | Blur radius | Y offset | Use |
|---|---|---|---|---|
| 1 | 0.08 | 4 | 2 | Cards at rest, list containers |
| 2 | 0.12 | 8 | 4 | Pressed or selected cards, raised buttons |
| 3 | 0.16 | 12 | 8 | Bars, toolbars, sticky chrome |
| 4 | 0.20 | 16 | 12 | Floating actions, popovers, snackbars |
| 5 | 0.24 | 24 | 16 | Sheets, dialogs, modal surfaces |

Rules:

- **Shadow color is not black.** Use the darkest neutral of the palette, or the background hue
  driven toward black. Pure black shadows on a tinted background read as dirty.
- **X offset is always 0.** A single light source directly above. Directional shadows require a
  designed light model and almost nothing here has one.
- **Blur radius is 2x the Y offset at low levels, narrowing to about 1.5x at high.** Keep the
  ratio; a large offset with a small blur reads as a hard sticker.
- **Dark mode does not use bigger shadows.** Shadows are nearly invisible on dark canvases.
  Substitute surface lightening: raise the surface fill by roughly 4-5% lightness per level and
  drop shadow opacity to 0.4x the table value. Depth in dark mode is a value difference, not a
  shadow.

### Tonal vs cast elevation

Two independent mechanisms; pick one per surface.

- **Tonal** — the surface itself lightens or takes a tint overlay derived from the accent color.
  This is the default for anything in Layers 1-3. It survives dark mode, costs nothing to render,
  and never smudges.
- **Cast** — an actual drop shadow. Use only when the surface must feel physically lifted off the
  content beneath: Layers 4 and 5.

Never apply both at the same level. A card with a tint overlay *and* a shadow at Level 1 is the
classic "make it look expensive" mistake and reads as noise.

### Materials, blur, and glass

Translucent materials are a depth tool, not a texture. They are legitimate when the content behind
them genuinely moves — a bar over a scrolling list, a sheet over a map. They are illegitimate as a
surface style for static cards.

- Backdrop blur 20-30 for chrome bars, 40-60 for full-screen overlays.
- A material surface still needs a hairline border at about 0.08-0.12 opacity or its edge
  disappears over light content.
- Text on a material surface must pass contrast against the *worst case* content behind it, not
  the average. If you cannot guarantee that, add a scrim under the text.
- Cap total translucent surfaces on screen at 2. Three or more and the depth ordering becomes
  unreadable.
- Where the platform supplies a native adaptive material for chrome, use it rather than a custom
  blur — a hand-rolled blur bar loses the system's automatic contrast adaptation.

### Depth per visual strategy

- **Editorial**: flatten. Level 1 for cards, nothing higher outside modals. Imagery carries the
  depth; a shadow under a photo competes with it.
- **Spatial**: this is where the scale earns its keep. Use Levels 1-3 to express containment
  hierarchy. Do not add extra shadow beyond the scale to feel expensive.
- **Cinematic**: suppress elevation on content entirely — Level 0 on the immersive surface. Only
  the control layer (scrubbers, overlaid buttons) is elevated, and it is elevated hard, at Level 4.

---

## 3. Motion Timing

Four durations and three springs. Everything in the product maps to one of these seven. If a value
is not on this list, it needs a written reason.

| Token | Duration | Curve | Use |
|---|---|---|---|
| instant | 100 | ease-out | State toggles, hover, checkbox, ripple onset |
| fast | 200 | ease-out | Entering elements, tooltips, chrome fades, tab switches |
| standard | 300 | ease-in-out | Screen-level content changes, expand/collapse, sheets |
| slow | 500 | ease-in-out | Full-screen transitions, ambient, onboarding beats |

| Spring | Response | Damping | Character |
|---|---|---|---|
| smooth | 0.40 | 0.80 | Default for anything spatial. No visible overshoot. |
| lively | 0.50 | 0.60 | Hero expansion, sheet presentation. Slight settle. |
| bouncy | 0.60 | 0.40 | Success, celebration, single high-leverage moment only. |

Additional fixed values used across the system:

- Press feedback: scale to 0.97, spring response 0.25 / damping 0.70. Never below 0.95 — deeper
  than that reads as a bug on large surfaces.
- Hero / container transform: spring response 0.35 / damping 0.80-0.85.
- Stagger delay: 50 ms per item, capped at 8 items (400 ms total). Past that, everything after
  item 8 uses the item-8 delay. Uncapped stagger on a 40-row list takes 2 seconds and feels broken.
- Entrance offset for staggered items: 20 along the scroll axis, paired with opacity 0 to 1.
- Swipe-to-dismiss threshold: 150 of travel. Opacity falls linearly to 0 at 400 of travel so the
  gesture reads as reversible until commit.
- Chrome auto-hide delay in immersive contexts: 3000 ms idle, 200 ms fade out, 200 ms fade in.

**Asymmetry rule.** Exits are faster than entrances — roughly 0.7x the entrance duration. Users
have already decided to leave; making them wait for a symmetric exit is the most common way an
interface feels sluggish while every individual number looks reasonable.

**Directional consistency.** A thing that entered from the trailing edge exits to the trailing
edge. A sheet that rose from the bottom returns to the bottom. Reversing direction on exit breaks
the spatial model the entrance just built.

---

## 4. What Animates and What Does Not

### Animate

- **Opacity and transform only.** Translate, scale, rotate, and opacity are the compositor-safe
  set on every platform. Everything else risks a layout pass per frame.
- **Continuity between states.** If element A becomes element B, connect them: shared-element or
  container transform. This is the highest-value motion in the product and usually the only one
  that changes comprehension rather than mood.
- **State that the user cannot otherwise see changing.** A row leaving a list, a count
  incrementing, a validation flipping.
- **Chrome appearing and disappearing** — it must fade, never pop, or the user loses track of
  where controls live.

### Do not animate

- Width, height, top, left, margin, padding, border-width, font-size. Animate a transform instead.
- Text content itself. Animated numbers are acceptable; animated words are not readable mid-flight.
- Anything on first paint that delays first meaningful content.
- More than one element competing for attention at once. Two simultaneous non-coordinated
  animations means neither is read.
- Purely decorative loops on a screen where the user has a task. Ambient motion belongs to empty
  states, splash moments, and immersive backgrounds — nowhere else.

### The two-pattern budget

Ship with at most **two** distinct transition patterns: one for the primary content path
(container transform or shared element) and one for everything else (fade, or fade-through between
unrelated destinations). Four patterns in one app is not richness, it is an absence of decision.
Particles, confetti, glow, and shake are single-moment tools — one of them, once, at the app's
genuine success moment. Used as ambient decoration they are a forbidden pattern.

### Choreography

When several elements enter together, they are one gesture, not several. Order by reading
sequence, stagger at 50 ms, and let the last element land before the user could plausibly act —
under 500 ms total. If the user can interact during the entrance, the entrance is too slow.

Pair motion with haptics only at commit points: selection change, successful action, error. A
haptic on every animation trains the user to ignore all of them.

---

## 5. Reduced Motion

Reduced motion is not "no motion." Removing all transitions makes state changes unreadable, which
is a worse accessibility outcome than the motion was. Substitute, do not delete.

| Normal | Reduced-motion substitute |
|---|---|
| Container transform / shared element | Cross-fade at `fast` (200) |
| Slide, push, directional transitions | Cross-fade at `fast`; no translation |
| Spring / bounce / overshoot | Linear or ease-out at the equivalent duration, no overshoot |
| Parallax and scroll-linked transforms | Static; element sits at its resting position |
| Staggered entrance | All items appear together, single fade |
| Skeleton shimmer | Static skeleton at the mid opacity (about 0.6) |
| Confetti, particles, glow, shake | Static success or error state with the same color semantics |
| Auto-playing ambient background | First frame, held |

Rules:

- Read the OS-level reduced-motion preference; do not build a bespoke in-app toggle as the only
  control. Honor the system, then optionally offer an in-app override.
- Opacity changes are safe under reduced motion. Large-area translation, scale above about 1.1,
  rotation, and parallax are not.
- Auto-playing video and looping animation must be pausable and must not loop more than 5 times
  without user action.
- Reduced-motion paths need testing, not assumption. A cross-fade substituted for a shared element
  frequently exposes a layout the shared element was hiding.

---

## 6. Performance Budget

- Every animation holds 60 fps on the lowest-tier supported device. If it cannot, cut it — a
  janky effect reads worse than no effect.
- Promote to a compositor layer only for the duration of the animation, then release. Permanent
  layer-promotion hints on many elements cost more memory than they save frames.
- Blur is the most expensive effect in the system. Never animate blur radius; cross-fade between
  two states instead. Never stack blurred surfaces.
- Shadow blur radius above 24 on a large surface is expensive on every platform; use a
  pre-rendered or tonal treatment instead.
- Scroll-linked effects run on every frame of scroll. Cap them at one per screen and drive them
  from a single scroll value, not from per-element geometry reads.

---

## 7. Checklist

- [ ] Every elevated surface maps to one of the six layers and one of the five levels
- [ ] No surface carries both tonal and cast elevation at the same level
- [ ] Adjacent stacked surfaces differ by exactly one level
- [ ] Shadow color is the palette's dark neutral, X offset 0
- [ ] Dark mode expresses depth by surface lightness, not by larger shadows
- [ ] Two or fewer translucent surfaces on any screen; each has a hairline border
- [ ] Every duration in the codebase is one of the four tokens or three springs
- [ ] Exits are about 0.7x the entrance duration and reverse the entrance direction
- [ ] Only transform and opacity animate; no layout properties
- [ ] Two or fewer transition patterns across the whole app
- [ ] Stagger capped at 8 items / 400 ms
- [ ] Celebration effects appear at exactly one moment in the product
- [ ] Reduced-motion substitutes exist for every pattern above and have been visually tested
- [ ] All motion holds 60 fps on the lowest supported device
