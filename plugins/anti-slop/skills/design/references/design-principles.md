# Anti-AI-Slop Design Principles

Platform-neutral rulebook for building an interface that does not read as machine-generated. Each
section names a *tell* — a visible property that signals "an AI built this" — says why it reads that
way, gives the rule that replaces it, and gives a check runnable against a codebase or a screenshot.
Every rule is a threshold, a count, or a ratio, so it can be checked. They are defaults: the user's
brief, an established brand or design system, and the values of a visual direction the project has
chosen on purpose outrank them, except for the accessibility floors.
Platform files supply syntax; this file supplies the judgement. Governing idea: **quality is not more
effects. It is stronger taste, clearer hierarchy, better product fit, and more restraint.** If the product still feels
intentional after you delete every gradient, blur, and decorative animation, the system is working.

## 1. Default component-library look

**Tell** — the product looks like the library's documentation site: default palette, radius, button,
card, spacing rhythm, font stack. **Why AI** — the library's happy path is the highest-probability
output, so the result is a screen a hundred other products already shipped.

**Rule** — a component library is an implementation input, never the product identity. At minimum
these four are overridden from defaults before shipping: the color ramp, both type families, the
radius set, the elevation set. Copy structure from references; never copy taste. Reject any
reference section that does not do a job the product actually has.

**Check** — grep for the library's default token names surviving into product code (expect zero).
Show a screen and ask which library built it. If they can name it, it is not done.

## 2. Uniform spacing, radius, and shadow

**Tell** — every gap identical, every corner identical, every card floating at the same height.
**Why AI** — uniformity is what you get when spacing is decided per-component instead of
per-composition. Humans vary rhythm to signal grouping; a generator deciding each component in
isolation cannot.

**Rule**
- Spacing comes from an 8pt grid: `4, 8, 12, 16, 24, 32, 48, 64`. 8 is base, 16 the common inner
  padding, 32 the common section break. Two additions only: 2 for an optical nudge, and larger
  multiples of 8 (from 56 up) for page-level layout. Values between the steps, such as 20 or 40, are off the scale.
- Related items sit one step apart; unrelated groups at least two steps apart. If the label-to-field
  gap equals the group-to-group gap, grouping is invisible.
- Radius: at most **three** values per product, each bound to a role — 4pt inline controls and
  chips, 8-12pt surfaces and cards, pill for status and avatars. A chosen
  direction or platform style may set other values for a role, such as 0 for full-bleed media with
  24-28 for floating panels; the limit of three stays. One radius everywhere is as much a
  tell as ten.
- Elevation: a five-level ladder pairing opacity/blur/y-offset — `0.08/4/2`, `0.12/8/4`,
  `0.16/12/8`, `0.20/16/12`, `0.24/24/16`. Any one screen uses **at most three** of the five. If
  every card is level 2, the screen has no hierarchy, it has a texture.

**Check** — every spacing literal on the grid; distinct radii <= 3; zero ad-hoc shadow definitions;
elevation levels on the busiest screen between 2 and 3.

## 3. The stock centered hero

**Tell** — eyebrow, centered headline, centered subhead, two side-by-side buttons, gradient blob
behind, repeated at the top of every screen. **Why AI** — the most-reproduced layout on the
internet, therefore the highest-probability completion for "make a landing page."

**Rule**
- A hero exists only on screens whose job is orientation or conversion. List, detail, settings, and
  form screens get a title and get on with it. Hero-header-by-default is forbidden.
- One dominant layout idea per screen. An off-center anchor, an oversized numeral, a full-bleed
  image with text overhanging it, or a deliberate asymmetric split all beat a centered stack — pick
  one and commit.
- The headline names a specific outcome using a noun from the product's own domain.

**Check** — hero blocks on <= 1 in 5 screens. If the centered stack is your only composition, you
have one idea.

## 4. Emoji and default icon sets

**Tell** — emoji in headings, buttons, list rows, empty states; or every icon drawn from the
platform's stock symbol set. **Why AI** — emoji cost a generator nothing and cost the product its
credibility; stock symbol sets are instantly recognizable and make every app look like an OS
settings screen.

**Rule**
- **Zero emoji in UI strings.** Headings, buttons, list items, toasts, empty states, in-product
  copy. Hard rule, no exceptions.
- Choose **one** icon collection and use it exclusively. Never mix. Never fall back to the platform
  default set as a stopgap.
- System icons are acceptable only where users expect the system glyph: back/forward, share, search,
  compose, delete, settings gear, accessibility-critical affordances.
- System icons must be replaced with custom artwork in every identity-defining position: tab bar,
  feature and section icons, onboarding steps, settings row icons, empty-state art, and anything
  appearing in a store screenshot. Draw or choose the set together so weight, corner treatment, and
  optical size stay consistent. Export as vector. Sizes: 16 inline, 20 default, 24 prominent,
  32 feature.

**Check** — grep user-facing strings for emoji codepoint ranges (expect zero). Group icon references
by collection (expect one, plus a bounded system-glyph allowlist).

## 5. Flat gray-on-white with one accent

**Tell** — white page, gray text, gray borders, one saturated accent on every interactive thing; or
its twin, a purple-to-blue gradient standing in for a brand. **Why AI** — the safest palette,
therefore the most likely. It also collapses semantics: if selection, links, success, and the
primary button are one color, color carries no information.

**Rule**
- The neutral ramp needs at least **three** distinguishable surface levels — page background, raised
  surface, recessed/muted surface — before any accent appears. Two levels is flat.
- Color is semantic before decorative: distinct tokens for primary, secondary, success, warning,
  destructive, and info, each with a paired foreground token that passes contrast on its own
  background.
- Neutrals carry a hue. Fully desaturated grays read as unfinished; bias the ramp toward the brand.
- Contrast floors: 4.5:1 body text, 3:1 large text, non-text boundaries, and focus rings. Verify in
  both themes, not one.
- Never hardcode a color literal in component code; every color resolves through a semantic token.
- **Grayscale test**: desaturate a screen. If hierarchy collapses, color was doing structure's job.

**Check** — >= 3 neutral surface tokens actually rendered; zero raw hex/rgb in components; contrast
checker passes both themes; grayscale test passes on the three most important screens.

## 6. Missing hover, focus, and active states

**Tell** — buttons and rows that look identical whether pointed at, pressed, or tabbed to. **Why
AI** — states are invisible in a static screenshot, so a generator optimizing for "looks right"
skips them. This is the fastest way to tell a real product from a mock.

**Rule** — every interactive element defines **six** states: rest, hover (pointer devices), focus
(visible indicator, never suppressed), active/pressed, disabled, loading. Pressed must be
perceptible without hover — on touch it is the only feedback the user gets. Focus indicators clear
3:1 against both the element and its background.

**Check** — six states enumerated per interactive component. Tab through every screen: if focus ever
disappears, it is a defect. Tap on a touch device: every target visibly acknowledges the press.

## 7. Absent depth, or blur on everything

**Tell** — everything on one plane; or the inverse, glass and blur on every surface so nothing is
above anything. **Why AI** — depth requires deciding what outranks what, and a generator treating
components independently has no basis for that, so it either flattens everything or frosts
everything.

**Rule**
- Depth is a hierarchy statement, not a finish. Something is elevated only because it outranks
  something else in attention order: modal over content, floating action over list, selection over
  rest.
- Layering devices — overlap, bleed, headers that compress on scroll, content sliding under chrome —
  carry more signal than shadow and cost less credibility.
- Translucency is a signature device. Cap it: **one** signature device per screen, **two** across
  the product. Gradient hero plus glass nav plus floating cards plus badge overload is four — that
  is the slop stack.
- Never replace standard navigation or tab chrome purely to look different; only when a custom shell
  measurably improves comprehension.

**Check** — signature devices <= 1 per screen, <= 2 per product. Every elevated surface justified in
one sentence of attention order.

## 8. A type scale with no contrast

**Tell** — headings, body, and captions all inside a narrow band: everything 14-24pt, everything
weight 500 or 600, one line height everywhere. **Why AI** — safe, legible, and voiceless. Hierarchy
comes from position only, so the eye has nowhere to land.

**Rule**
- **Largest text on a screen >= 2.5x body size** (2x is enough on dense utility screens); on impact screens (hero, onboarding, empty state,
  celebration) >= 3.5x — a 57/16 display-to-body relationship is a good anchor. **If your largest
  text is under 2x your body text, the screen reads flat** no matter how correct the spacing is.
- At least two weights separated by 200 or more. 400 against 700 reads as contrast; 500 against 600
  does not.
- Line height is a function of size, not a constant: body 1.4-1.6, display 1.0-1.15. One line height
  everywhere is a tell on its own. Letter spacing tightens as size grows — slightly negative on
  display, slightly positive on small labels and caps.
- Two families maximum absent a stated reason. Never ship the platform's default UI font as the
  brand voice. Body measure 45-75 characters; full-width paragraphs on a wide screen are a bug.

**Check** — compute largest-rendered / body per screen (flag < 2.5, or < 2 on dense utility screens). Weight spread >= 200. At least
two distinct line-height ratios. Font family is not the platform default.

## 9. Motion that decorates instead of clarifying

**Tell** — everything fades and rises on scroll, every card lifts on hover, particles or confetti as
generic polish, parallax with no narrative reason. **Why AI** — motion added because motion is
available. It advertises that the animation library is installed rather than explaining what changed.

**Rule**
- Every animation answers "what changed, and where did it come from?" If it answers neither, delete
  it.
- Duration ladder: 100ms instant (state acknowledgement), 200ms fast (small transitions), 300ms
  standard (view changes), 500ms slow (deliberate reveals). Nothing responding to direct input
  exceeds 300ms; no transition exceeds 500ms. Looping loading indicators are the exception.
- Springs: response ~0.4 with damping ~0.8 is the default. Bouncy (damping ~0.4) is a
  celebration-only tool. Entrance stagger is 50ms per item, capped at 8 items, then the rest
  appear together.
- Pick a **small motion vocabulary** — two or three effects — and repeat it. Rich, hand-crafted
  motion is reserved for high-leverage moments: onboarding, first success, milestone. Do not stack
  every available effect into one product.
- Animate compositor-friendly properties only (transform, opacity, clip-path); layout-bound
  properties both stutter and look cheap. Honor reduced-motion by substituting a cross-fade or
  instant change, not by shortening duration.

**Check** — list every animation with trigger and duration; delete any whose "what changed" column
is empty. Distinct effects <= 3. Reduced-motion path exists and was tested.

## 10. Fake sophistication and hierarchy-free grids

**Tell** — stat tiles on a product with no metrics, dashboard layout on something that is not a
dashboard, settings as a card gallery, testimonial and logo walls lifted verbatim from a kit, bento
grids where content does not chunk, and three-across grids where every card is identical in size,
weight, shadow, and internal layout. **Why AI** — these patterns look like "a serious product," and
a loop over an array is the cheapest possible layout. Identical cards make every item equally
important, which means none of them are.

**Rule**
- A pattern is allowed only when the product's real data or real user goal demands it. Stat tiles
  only when the core object is a metric. Settings stay lists unless a real grouping problem exists.
- If items differ in importance, the layout must show it: one item at least 1.5x the area of the
  smallest, a different internal composition for the lead item, or a column-count change partway
  down. If items are genuinely interchangeable, use a list or table and stop pretending the grid was
  a decision.

**Check** — for each such pattern, name in one sentence the product data or user goal it serves;
anything unjustifiable is decoration and gets removed. Measure largest-to-smallest area ratio in
each grid — exactly 1.0 on non-interchangeable items means hierarchy is missing.

## 11. Decorative but useless empty, error, and loading states

**Tell** — an illustration and "No items yet." A centered spinner on a screen whose layout is
already known. "Oops! Something went wrong." **Why AI** — the state was treated as a visual slot
rather than the most important teaching moment in the product.

**Rule**
- Every empty state names the first action in the user's own vocabulary and provides the control to
  take it, in place, without navigating away. Illustration is optional; the first action is not.
- Error states say what happened, what it means for the user's data, and what to do next.
- When the shape of incoming content is known, show a skeleton matching that shape. A spinner is
  correct only when the result shape is genuinely unknown.

**Check** — every empty/error/loading state has a named next action or a shape-matching skeleton.
Count "Something went wrong" strings; expect zero.

## 12. Copy tells

**Tell** — "Seamlessly," "Effortlessly," "Unlock," "Elevate," "Supercharge," "Take your X to the
next level," "Powerful yet simple," "Welcome to [App]!", three-adjective feature blurbs, and a
subhead that restates the headline in longer words. **Why AI** — the highest-probability strings for
"write marketing copy," and content-free: they assert value instead of naming it.

**Rule**
- Headline names a concrete outcome using a noun from the product's domain. If it would work
  verbatim for a different product, rewrite it.
- The subhead adds new information — a constraint, a mechanism, a number. Never a rephrasing.
- Buttons name the action and its object ("Create invoice", not "Get started"), except where the
  destination genuinely is generic. Prefer the number to the adjective: "Imports 4 years of history"
  beats "powerful import."
- One voice across product and marketing. Sentence case unless the brand committed otherwise. No
  exclamation marks in UI chrome.

**Check** — grep the string catalogue for the banned phrases above. Every headline/subhead pair: the
subhead contains at least one fact absent from the headline. Every primary button label contains a
verb and an object.

## 13. Tokens bypassed in component code

**Tell** — arbitrary padding values, one-off shadows, inline colors, magic durations scattered
through components. **Why AI** — each component was generated in isolation with locally plausible
values, so the system exists in the theme file and nowhere else.

**Rule** — component code references tokens only: semantic colors, grid spacing, the type scale, the
elevation ladder, the radius set, the duration ladder. If a needed value has no token, add it to the
system deliberately rather than inlining it.

**Check** — grep components for raw color literals, off-grid spacing numbers, inline shadow
definitions, and numeric durations. All four counts zero.

## Audit checklist

Run against a codebase and its rendered screens. Treat an unchecked box as a defect
unless the brief or the brand explains it.

**Strings and iconography**
- [ ] Zero emoji in any user-facing string
- [ ] One icon collection used exclusively; system glyphs confined to the expected-position allowlist
- [ ] Tab bar, onboarding, feature, settings-row, and empty-state icons are custom artwork
- [ ] Zero banned marketing phrases; every subhead adds a fact the headline lacks
- [ ] Every primary button label has a verb and an object; zero exclamation marks in UI chrome

**Tokens**
- [ ] Zero raw color literals in component code
- [ ] Every spacing value on the 8pt grid; distinct radii <= 3, each bound to a role
- [ ] Shadows come only from the elevation ladder; <= 3 levels on any one screen
- [ ] Durations come only from the duration ladder

**Color**
- [ ] >= 3 distinguishable neutral surface levels rendered
- [ ] Semantic tokens exist for primary, secondary, success, warning, destructive, info
- [ ] Body >= 4.5:1, large text and non-text boundaries >= 3:1, verified in both themes
- [ ] Grayscale test passes on the three most important screens

**Typography**
- [ ] Largest-to-body ratio >= 2.5x, >= 3.5x on impact screens, never < 2x on dense utility screens
- [ ] Weight spread >= 200; at least two line-height ratios (body 1.4-1.6, display 1.0-1.15)
- [ ] Not the platform default UI font; <= 2 families; body measure 45-75 characters

**Structure**
- [ ] Hero blocks on <= 1 in 5 screens, only for orientation or conversion
- [ ] One dominant layout idea per screen; more than one composition pattern across the app
- [ ] Every stat tile, dashboard, bento, or card grid justified by real product data in one sentence
- [ ] Uniform grids show a >= 1.5x area ratio or are replaced by lists
- [ ] <= 1 signature device per screen, <= 2 per product; standard nav chrome retained by default

**Interaction and motion**
- [ ] Six states per interactive element: rest, hover, focus, active, disabled, loading
- [ ] Keyboard tab pass never loses the focus indicator; touch press feedback visible without hover
- [ ] Every animation names what changed; distinct effects <= 3
- [ ] Direct-input responses <= 300ms; no transition exceeds 500ms; stagger 50ms, capped at 8 items
- [ ] Reduced-motion path exists and was tested

**States**
- [ ] Every empty state names the first action and provides its control in place
- [ ] Every error state says what happened, what it means, and what to do
- [ ] Skeletons match content shape wherever the shape is known

**Final test**
- [ ] Delete every gradient, blur, and decorative animation. Does the product still feel
      intentional? If not, structure was never doing the work.
