# Premium Web — Design Direction

> **Design system:** the anti-AI-slop rulebook, token taxonomy and visual-strategy system are
> platform-neutral and live in `premium-core/references/design/` — read `principles.md` before writing UI, `tokens.md` for the
> token contract, `strategies.md` to pick a visual direction, and `premium-core/references/design/adapters/web.md` for how each
> maps to this platform.


Establish visual identity and component selections using DaisyUI 5 primitives + Tailwind UI reference patterns. Framework-agnostic — produces design decisions that feed into either Next.js or Astro create workflows.

## Step 1: Brand Context

Check for existing context:
- `.premium/research/product-context.json` — product positioning
- `.premium/research/design-inspiration.json` — competitor design patterns

If missing, ask:
1. **Product category** — SaaS, e-commerce, content, developer tool?
2. **Brand personality** — Professional, playful, minimal, bold, luxurious?
3. **Competitors to differentiate from** — Who should you NOT look like?
4. **Where should the UI stay plain?** — Which parts should feel straightforward and familiar rather than stylized?

## Step 2: Color Palette

### 2.1 BM25 Design Search

Run BM25 design search with the product description. Collect:
- Color palettes from similar products
- Light/dark mode patterns for the category
- Accent color trends

### 2.2 Palette Selection

Use `npx skills use obra/superpowers@brainstorming` + thinking-graph to choose:
- **Primary** — main brand color (buttons, links, focus rings)
- **Secondary** — complementary accent
- **Destructive** — error/danger states
- **Muted** — backgrounds, disabled states
- **Background/Foreground** — base page colors

Present 2-3 palette options with rationale:
```
Palette A: "Trust" — Blue primary, cool grays
  Primary: oklch(0.6 0.15 240)   — Professional, reliable
  Good for: SaaS, enterprise, fintech

Palette B: "Energy" — Amber primary, warm neutrals
  Primary: oklch(0.75 0.15 80)   — Inviting, optimistic
  Good for: E-commerce, consumer, marketplace

Palette C: "Bold" — Violet primary, high contrast
  Primary: oklch(0.65 0.25 300)  — Distinctive, creative
  Good for: Developer tools, creative platforms
```

### 2.3 Generate Tokens

Output the Tailwind v4 `@theme` block with chosen palette (light + dark mode). See `references/shared/design-system.md` for the full token structure.

## Step 3: Typography

Invoke `google-font-downloader` to browse and select:
- **Display font** — for headings and hero text
- **Body font** — for readable content
- **Mono font** — for code blocks (if relevant)

Present 2-3 font pairing options. Consider:
- Category conventions (SaaS → Inter/Geist, editorial → serif, developer → monospace-friendly)
- Competitor differentiation
- Performance (variable fonts preferred)

## Step 4: Component Selection

Based on the product's page needs, select specific Tailwind UI components.

### 4.1 Identify Pages

Ask: "What pages does your product need?"

Common patterns:
- **SaaS:** Landing + Pricing + Dashboard + Settings + Docs
- **E-commerce:** Storefront + Category + Product + Cart + Checkout + Account
- **Content:** Home + Blog + Article + About + Contact
- **Developer tool:** Landing + Docs + Playground + Pricing + Changelog

### 4.2 Map Pages to Components

For each page, select specific Tailwind UI reference components. Tailwind UI is a paid product and its code is not included here: use the names to describe the layout, and ask the user for the code if they have a license.

**Marketing/public pages** → Tailwind UI "Marketing"
Select one variant per section.

**App/dashboard pages** → Tailwind UI "Application UI"
Select layout + elements.

**E-commerce pages** → Tailwind UI "Ecommerce"
Select per page.

### 4.3 Present Selection

Before finalizing a component map, reject “fake sophistication” choices:
- Do not pick stats/metric cards unless the product genuinely revolves around metrics.
- Do not combine multiple premium tropes on one page by default.
- Pick one dominant layout idea per screen and let the content do the work.

```
Component Selections for {Product Name}
════════════════════════════════════════

Landing Page:
  Header:   headers--with-full-width-flyout-menu
  Hero:     heroes--split-with-image
  Features: feature-sections--centered-2x2-grid
  Pricing:  pricing--three-tiers-with-toggle
  Footer:   footers--4-column-with-newsletter

Dashboard:
  Layout:   sidebar--brand-dark + stacked--card-layout
  Tables:   tables--full-width-with-avatars
  Stats:    stats--trending-in-cards
  Forms:    form-layouts--labels-on-left

Approve? [yes / swap components / add pages]
```

## Step 5: DaisyUI Integration Strategy

Decide where DaisyUI 5 semantic classes add value vs. where raw Tailwind UI patterns are better:

**Use DaisyUI classes for:**
- Buttons (`btn btn-primary`, `btn-outline`, `btn-ghost`)
- Badges (`badge badge-success`)
- Alerts (`alert alert-info`)
- Cards (simple cards where `card` class suffices)
- Toggles, checkboxes, radios
- Loading states (`loading loading-spinner`)
- Tooltips, modals (simple cases)

**Use Tailwind UI references for:**
- Complex page layouts (sidebars, multi-column, stacked)
- Navigation (headers with flyout menus, mobile nav)
- Data tables with sorting/filtering
- Command palettes
- Checkout flows
- Any component needing specific structural patterns

**The layering rule:** Start with Tailwind UI structure, replace utility-heavy patterns with DaisyUI semantic classes where they exist. DaisyUI reduces code; Tailwind UI provides the structural blueprint. Neither should be copied wholesale — simplify or remove sections that do not serve the product.

## Step 6: Motion Design

Establish animation philosophy:
- **Subtle:** Micro-interactions only (button hover, key state feedback) — professional/enterprise
- **Expressive:** Page transitions + selective scroll animations + a few entrance effects — consumer/creative
- **Minimal:** No animations, instant transitions — performance-critical/developer tools

Avoid defaulting to parallax, reveal-on-scroll, or card-lift everywhere. Motion should clarify hierarchy, not advertise that animation is available.

Select Framer Motion patterns from `references/shared/design-system.md` section 8.

## Output

This skill produces a **design decision document** saved to `.premium/design/`:
- `palette.json` — color tokens
- `typography.json` — font selections
- `components.json` — Tailwind UI component selections per page
- `motion.json` — animation philosophy and patterns

These are handoff artifacts for the framework-specific `create` workflows. They should be followed unless the implementation phase finds a concrete technical reason to deviate.
