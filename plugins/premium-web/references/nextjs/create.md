# Next.js Create

> **Design system:** the anti-AI-slop rulebook, token taxonomy and visual-strategy system are
> platform-neutral and live in `premium-core/references/design/` — read `principles.md` before writing UI, `tokens.md` for the
> token contract, `strategies.md` to pick a visual direction, and `premium-core/references/design/adapters/web.md` for how each
> maps to this platform.


Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 1: Detection

Scan the project using `references/nextjs/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

Present what needs creation:
```
Creative elements to build:

  design-system: ✗ No custom theme — need palette + tokens + components
  animations:    ✗ No premium animations
  typography:    ✗ No custom fonts
  icons:         ✗ No custom icon set
  monetization:  ✗ No pricing/paywall page (billing configured by init)

Create all? Or pick areas: [design, animations, typography, icons, pricing]
```

## Step 2: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 BM25 Design Search

Run BM25 design search with the product description to find relevant design inspiration and patterns. Collect:
- Color palettes from similar products
- Layout patterns for the product category
- Component styles that match the brand personality

### 2.2 Theme Selection

Use `npx skills use obra/superpowers@brainstorming` + thinking-graph to choose direction:
- Brand personality → color/typography mood
- Light + dark mode palette
- Border radius philosophy (sharp, rounded, pill)
- Shadow/elevation system

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.3 Apply Design Tokens

From `references/shared/design-system.md`:

Update `packages/ui/globals.css` with Tailwind v4 `@theme` block:
- Color tokens: primary, secondary, accent, destructive, muted (light + dark)
- Spacing scale: consistent increments
- Border radius tokens
- Shadow/elevation tokens
- Typography scale tokens

### 2.4 Build Component Library

Use component references as the foundation. If the user has a Tailwind UI license, ask them for the matching components from their own copy; this marketplace does not include any. Otherwise build from DaisyUI 5 and Headless UI. Pick by what's being built:

- **Marketing pages** (landing, pricing, heroes, CTAs): Tailwind UI "Marketing"
- **App UI** (dashboards, forms, tables, sidebars): Tailwind UI "Application UI"
- **Ecommerce** (product pages, carts, checkout): Tailwind UI "Ecommerce"

Read the matching reference, if there is one, then adapt it:
1. Identify what to keep, simplify, and remove from the reference before writing code
2. Apply the project's `@theme` design tokens (replace default Tailwind UI colors)
3. Layer DaisyUI 5 semantic classes where they simplify (e.g., `btn`, `card`, `badge`)
4. Convert `<img>` → `next/image`, `<a>` → `next/link`
5. Add Framer Motion only where it clarifies state, navigation, or hierarchy
6. Export from barrel file in `packages/ui/src/components/`

For components NOT covered by Tailwind UI references, build from scratch using design tokens:
- All components use `cn()` utility and design tokens
- All components export from barrel file
- Prefer a simpler bespoke layout over overfitting a flashy reference

## Step 3: Animation Creation

If `animations` is missing:

### 3.1 Install Framer Motion

Add `framer-motion` to `packages/ui`:
- Create shared animation variants
- Wrap with `LazyMotion` for bundle optimization
- Respect `prefers-reduced-motion`

### 3.2 Page Transitions

- Route transition wrapper with fade/slide
- Loading states with skeleton shimmer
- `AnimatePresence` for enter/exit animations

### 3.3 Micro-Interactions

- Button hover/press feedback
- Card hover lift effect only on clearly interactive cards
- Form field focus animations
- Success/error state transitions
- Notification enter/exit

### 3.4 Scroll Animations

- `useInView` for long-form marketing sections that benefit from sequencing
- Parallax effects for hero sections only when imagery is central to comprehension
- Progress indicators for long pages

## Step 4: Typography Creation

If `typography` is missing:

1. Use `google-font-downloader` skill to download fonts
2. Configure via `next/font/local` or `next/font/google`
3. Set CSS variables: `--font-heading`, `--font-body`, `--font-mono`
4. Define typography scale in design tokens:
   - Display: 4xl-6xl for hero sections
   - Heading: xl-3xl for section headers
   - Body: sm-lg for content
   - Caption: xs for metadata
5. Create `Typography` component with semantic variants

**Research integration:** If design-inspiration research exists, suggest fonts that match competitor quality level and category tone.

## Step 5: Icon + Illustration Creation

If `icons` is missing:

### 5.1 Icon Library Setup

Choose ONE icon library for consistency (Lucide recommended for DaisyUI 5 compatibility):
- Configure tree-shaking (import individual icons only)
- Create icon component wrapper for consistent sizing

### 5.2 Custom Brand Icons

Use Bedrock Image MCP to generate brand-specific icons. See `references/shared/nova-assets.md`:
- **Navigation icons** — sidebar, tab bar (if applicable)
- **Feature section icons** — match design system style
- **Empty state illustrations** — consistent with brand
- Generate ALL in one batch for visual consistency

### 5.3 Marketing Illustrations

Use Bedrock Image MCP for:
- Hero section artwork
- Feature showcase illustrations
- Onboarding step graphics
- Error/404 page illustrations

Include theme color palette in all Bedrock Image prompts.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Pricing/Paywall Page Creation

If pricing page is missing (but billing package configured by `init`):

Build pricing page using:
- `Card` components for plan tiers
- Feature comparison table
- Toggle for monthly/annual pricing
- Social proof elements ("X teams using this plan")
- FAQ accordion section
- Animated transitions on plan selection only if they improve comparison clarity
- Design tokens for consistent styling

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

Build paywall/upgrade gate component:
- Inline upgrade prompts for gated features
- Modal upgrade flow with plan comparison
- Success celebration animation on upgrade

## Step 7: Verify

Run `turbo build` to ensure all new code compiles. Preview in dev server. Report what was created.
