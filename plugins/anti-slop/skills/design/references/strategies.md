# Visual Strategies

A visual strategy is the single decision that makes an app look like a product instead of a
framework demo. It is chosen once, before any screen is built, and it determines density,
hierarchy, the role of imagery, chrome posture, and motion character. Everything downstream —
type scale, spacing rhythm, depth, navigation, empty states — derives from it. Without a strategy,
each screen gets designed on its own and the app reads as assembled rather than authored: that is
a loud signal of AI-built software. This file is platform-neutral; the platform files translate it
into SwiftUI, Compose, React Native, or CSS.

Units below are written as bare numbers. Read them as pt (iOS), dp (Android), or px at 1x (web).

---

## 1. The Three Strategies

Three postures cover nearly every consumer product. They are not styles you can layer; they are
mutually exclusive answers to "what is this screen for."

### Editorial — content is the interface

The user came to read, browse, and discover. Imagery is not decoration, it is the primary
navigational affordance. Hierarchy comes from scale contrast, not from boxes. Screens are dense
with content and sparse with chrome.

- **Choose when**: the product's value is the content itself (articles, listings, recipes,
  places, curated collections); you have or can commission real photography; sessions are
  browse-shaped rather than task-shaped.
- **Do not choose when**: imagery is placeholder-grade or user-generated and uncurated. Editorial
  with bad photos is worse than Spatial with none. Also avoid for anything transactional where
  the user has a specific target and wants it fast.
- **Reference points**: Airbnb, Apple News, Pinterest, Google News.

### Spatial — structure is the interface

The user came to organize, manage, or check state. Surfaces are containers with clear boundaries;
depth exists to separate layers of a hierarchy, not to look expensive. Consistency beats
character — the user is scanning structured data and every inconsistency costs a fixation.

- **Choose when**: the product is a tool (tasks, notes, tracking, dashboards, settings-heavy
  apps); users return many times a day for short sessions; the data model is the mental model.
- **Do not choose when**: the product is meant to be felt rather than used, or when the content
  is inherently large and visual — Spatial will shrink it into cards and kill it.
- **Reference points**: Things 3, Notion, Linear, Google Keep, Apple Reminders.
- **Platform alias**: called "expressive" in Material-3 phrasing. Same posture.

### Cinematic — atmosphere is the interface

The user came to watch, listen, or be immersed. The UI's job is to get out of the way and then
reappear precisely when needed. Hierarchy is created by extreme size contrast between one hero
element and everything else, not by five intermediate steps.

- **Choose when**: media playback or a single dominant hero object per screen; the product
  competes on feel; full-bleed visuals are available at high quality.
- **Do not choose when**: the app has more than about 3 top-level sections, or when users need to
  compare items side by side. Cinematic makes comparison hard by design.
- **Reference points**: Netflix, Spotify, Apple TV+, Google TV.
- **Platform alias**: called "immersive" in Material-3 phrasing. Same posture.

---

## 2. Selecting One

| Signal | Editorial | Spatial | Cinematic |
|---|---|---|---|
| Content type | Magazine, lifestyle, content-rich | Utility, productivity, dashboard | Media, entertainment, storytelling |
| User behaviour | Browse / discover | Organize / manage | Watch / immerse |
| Screen density | High — imagery plus text | Medium — structured grids | Low — hero moments |
| Imagery role | Full-bleed, drives layout | Contained thumbnails, supports | Full-screen, takes over |
| Session shape | Long, undirected | Short, repeated, directed | Long, passive |
| Top-level sections | 3-5 | 3-5 | 2-3 |

Score all three against the table. If two tie, apply these tie-breakers in order:

1. **Asset reality wins.** No curated imagery, no Editorial or Cinematic. This overrides every
   other signal.
2. **Session length wins.** Under 60 seconds of median session, choose Spatial.
3. **Choose the more restrained one.** Spatial < Editorial < Cinematic by expressive cost. When
   genuinely undecided, take the cheaper posture — you can escalate later, you cannot quietly
   de-escalate.

Record the decision with: the chosen strategy, the two signals that decided it, which screens are
explicitly exempt, two competitor apps the product must **not** resemble, and whether the first
shipped pass is restrained or expressive. Write it down where the project keeps design decisions so later sessions inherit it rather than
re-deriving a different answer.

---

## 3. What Actually Changes

The strategy is only real if it changes numbers. This is the delta table. For the strategy you chose,
its values replace the default numbers in `references/design-principles.md`. The accessibility floors and the limits
on how many radii, elevation levels and signature devices to use still apply.

| Token axis | Editorial | Spatial | Cinematic |
|---|---|---|---|
| Display size (largest text) | 40-45 | 32 | 45-57 |
| Body size | 16-17 | 15-16 | 15-16 |
| Display-to-body ratio | 2.5:1 to 2.8:1 | about 2:1 | 3:1 to 3.8:1 |
| Distinct type sizes per screen | 4-5 | 3 | 2-3 |
| Section spacing | 32-48 | 16-24 | 48-64 |
| Item spacing within a group | 16-24 | 8-12 | 12-16 |
| Screen horizontal inset | 0 for media, 16-20 for text | 16 | 0 for media, 24 for text |
| Card corner radius | 12 (media containers 0-4) | 12, buttons and inputs 8 | 0 or 24-28, polarized |
| Card elevation | Level 1, flat | Level 1-2 | Level 0 on content, chrome only |
| Motion character | Container-transform hero expand | Directional push, short | Cross-dissolve, slow |
| Primary transition duration | 300 ms | 200-300 ms | 500 ms |
| Chrome posture | Recedes on scroll, transparent over hero | Persistent, legible, glass bar optional | Auto-hides, reappears on tap |
| Imagery aspect | 3:2 and 16:9 mixed, variable heights | 1:1 thumbnails, fixed | 16:9 and 2:3 full-bleed |
| Color role | Neutral canvas, photos carry color | Accent carries state and hierarchy | Dark canvas, color from content |

Three rules that fall out of this table:

- **The display-to-body ratio is the strategy's fingerprint.** If your largest text is under 2x
  your body text, the screen reads flat regardless of what you called the strategy. Editorial and
  Cinematic that fail this test have not actually been applied.
- **Spacing rhythm must be non-uniform.** Section gap should be at least 2x item gap. Uniform
  padding everywhere is one of the most recognizable template signals.
- **Radius must be consistent within a strategy.** Editorial and Spatial use one radius family;
  only Cinematic is allowed to polarize (0 for full-bleed, large for floating controls). Mixing
  four radii across one screen reads as low polish.

---

## 4. One Strategy Per App

Mixing strategies is the most common way a strategy decision gets wasted. A Cinematic home over a
Spatial detail over an Editorial settings screen produces three apps in a trenchcoat.

The rule: **the shell is single-strategy, always.** Navigation chrome, tab treatment, transition
character, type scale, and spacing rhythm are set once at the root and are not overridden per
screen. Individual screens may deviate on *composition* — a media detail screen inside a Spatial
app may go full-bleed — but it keeps the shell's type scale, its radius family, and its motion
timings.

A per-screen override is legitimate only if you can write one sentence naming the comprehension
or conversion problem it solves. "It looks better" is not that sentence. Record every override
alongside the strategy decision; if the overrides outnumber the conforming screens, you picked the
wrong strategy — change the shell instead.

Screens that stay platform-stock in every strategy, because the platform already solves them and
deviation costs trust:

- Settings and its sub-pages
- Auth, onboarding forms, and any text-entry-heavy flow
- Permission prompts and system dialogs
- Error and offline states
- Legal, terms, and account deletion

---

## 5. Navigation Implications

Navigation is where strategy becomes most visible and where the most damage gets done. Start from
the platform default. Replace it only when the strategy makes a specific promise the default
breaks.

**Editorial — receding chrome over a hero.** No opaque bar at scroll top. Hero region 300-320
tall, pinned with a parallax factor of about 0.3 (content moves at full speed, hero at 30%) and
overscroll stretch. A gradient scrim from transparent to about 60% black over the lower 40% of the
hero keeps overlaid text legible. Title crossfades from hero-overlay to bar-inline across the
first 120 of scroll. Back affordance is a circular translucent control, not a naked chevron on a
photo.

**Spatial — a persistent, legible bar.** Bar height about 52. Background starts transparent and
gains its material or fill once scroll exceeds a 60 threshold; do not animate this continuously,
cross it once with a 200 ms fade. If floating, the bar is inset from screen edges and content is
padded about 80 from the top. Never let the bar's contrast drop below the body text minimum.

**Cinematic — minimal, morphing, auto-hiding.** Title scales 1.0 to 0.7 over the first 100 of
scroll; nothing else in the bar changes. Chrome auto-hides after 3 seconds of playback or
idle-scroll and returns on tap with a 200 ms fade. There is no large-title state.

**Tabs.** Pick from this table and then leave it alone.

| Signal | Standard tinted | Floating pill | Page swipe / drawer |
|---|---|---|---|
| Sections | 3-5 | 2-4 | 2-3 |
| Content type | Mixed utility and content | Homogeneous | Long-form, immersive |
| Fits strategy | Any | Spatial | Cinematic |
| Competitive need | Familiar and safe | Differentiated | Bold |

Standard platform tabs are the correct answer far more often than they feel like it. Use them when
the app has 4-5 utility sections, when the audience expects platform convention, or when the tab
bar simply is not part of the brand. Replacing standard chrome purely to look different is a
forbidden pattern.

**Search.** Editorial uses a full-screen overlay with a blurred backdrop. Spatial expands a pill
in place. Cinematic slides a field down from the top and filters results where they already sit.
Platform-native search is acceptable and often better on utility lists, settings filters, and any
screen already using native navigation — mixing custom search into native chrome looks broken.

---

## 6. Empty and Loading States

These are where AI-built apps give themselves away fastest, because they are the screens nobody
designs. Every strategy has to answer them.

**Empty states must lead to first value.** The structure is: a visual, a title naming the state in
the product's own language, one sentence of guidance, and exactly one action. A bare system icon
centered above gray text is a non-answer. Illustration is optional; the action is not.

- Editorial: a wide, content-shaped placeholder that previews what will appear here.
- Spatial: an inline state inside the container that would hold the data, so the layout does not
  collapse. Keep it compact.
- Cinematic: full-bleed atmospheric treatment; the empty state is a screen, not a card.

A minimal text-only empty state is acceptable for transient conditions (a search returning
nothing), for secondary utility views, and before illustration assets exist. Record why.

**Loading states must preserve layout.** Use skeletons matching the real content geometry, never a
centered spinner on an otherwise empty screen — a spinner throws away the layout and then the
content shifts in, which is both a CLS problem and an amateur signal.

- Skeleton shapes must match final content within about 10% of height, so nothing jumps.
- Skeleton shimmer: one direction, 1.2-1.5 s cycle, opacity oscillating roughly 0.4 to 0.8. Not a
  gradient sweep faster than 1 s; that reads as urgency the screen does not have.
- Show skeletons only after about 200 ms of latency. Below that, show nothing — a flash of
  skeleton is worse than a brief blank.
- After about 10 s, replace the skeleton with an explicit slow-network message and a retry action.

**Error states** inherit the empty-state structure: what happened in plain language, what the user
can do, one action. Never a raw error code as the headline.

---

## 7. Failure Checklist

Run this before calling a strategy applied.

- [ ] One strategy named, recorded, and inherited by future sessions
- [ ] Display-to-body ratio meets the strategy's target on the primary screen
- [ ] Section spacing is at least 2x item spacing; padding is not uniform
- [ ] Radius family consistent; no more than two radii plus the pill in normal use
- [ ] Elevation follows one scale; no card carries a shadow it did not earn
- [ ] Chrome posture matches strategy and is not custom-for-custom's-sake
- [ ] Every per-screen override has a one-sentence justification on record
- [ ] Settings, auth, permissions, and errors are stock
- [ ] Every list has a designed empty state with exactly one action
- [ ] Every async surface has a geometry-preserving skeleton, not a spinner
- [ ] Motion pattern count is 2 or fewer, not one of each available effect
- [ ] The app would still read as intentional with all gradients, glass, and decorative motion
      removed — if not, the strategy is doing no work and the effects are doing it all
