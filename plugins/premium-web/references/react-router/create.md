# React Router v7 Create

> **Design system:** the anti-AI-slop rulebook, token taxonomy and visual-strategy system are
> platform-neutral and live in `premium-core/references/design/` — read `principles.md` before writing UI, `tokens.md` for the
> token contract, `strategies.md` to pick a visual direction, and `premium-core/references/design/adapters/web.md` for how each
> maps to this platform.


Create premium UI and interaction surfaces for React Router apps.

## Step 1: Detect missing creative work

Identify gaps in:
- theme/tokens
- app shell
- dashboard/data-table UX
- complex forms
- animations and micro-interactions
- iconography and empty states

## Step 2: Design system

Use `references/shared/design-system.md` to define:
- semantic tokens
- typography scale
- border radius and elevation posture
- dark mode parity

Use Tailwind UI reference patterns as foundations, then adapt them to the product instead of copying them verbatim.

## Step 3: App-heavy UX

When appropriate:
- use TanStack Table for dense data surfaces
- add filter/search/sort UX that keeps state legible
- use Query loading/empty/error states consistently
- keep app shell navigation clear and restrained

## Step 4: Motion and polish

- Framer Motion only where it clarifies transitions or hierarchy
- respect `prefers-reduced-motion`
- prefer quick, quiet feedback over decorative spectacle

## Step 5: Verify

Confirm the new UI respects the chosen state model, routing model, and premium restraint.