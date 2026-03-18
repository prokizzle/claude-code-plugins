---
name: premium-nextjs-create
description: Use when creating design system elements, components, typography, icons, paywall/pricing pages, or marketing pages for a Next.js app. Triggers on 'create design system', 'build component library', 'set up typography', 'generate icons', 'build pricing page', 'create Next.js design', 'design my web app'
---

# Next.js Create

Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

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

Use `/brainstorming` + thinking-graph to choose direction:
- Brand personality → color/typography mood
- Light + dark mode palette
- Border radius philosophy (sharp, rounded, pill)
- Shadow/elevation system

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.3 Apply Design Tokens

From `references/premium-design-system.md`:

Update `packages/ui/globals.css` with Tailwind v4 `@theme` block:
- Color tokens: primary, secondary, accent, destructive, muted (light + dark)
- Spacing scale: consistent increments
- Border radius tokens
- Shadow/elevation tokens
- Typography scale tokens

### 2.4 Build Component Library

In `packages/ui/src/components/`:
- `Button` — primary, secondary, outline, ghost, destructive variants
- `Card` — elevated, outlined, interactive variants
- `Input` — with floating label, validation states, error messages
- `Dialog` / `Sheet` — modal and slide-over patterns
- `Toast` — success, error, info, warning notifications
- `Badge` — status indicators
- `Tabs` — navigation and content switching
- `DataTable` — sortable, filterable, paginated
- All components use `cn()` utility and design tokens
- All components export from barrel file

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
- Card hover lift effect
- Form field focus animations
- Success/error state transitions
- Notification enter/exit

### 3.4 Scroll Animations

- `useInView` for reveal-on-scroll sections
- Parallax effects for hero sections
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

Use nova-canvas MCP to generate brand-specific icons. See `references/nova-assets.md`:
- **Navigation icons** — sidebar, tab bar (if applicable)
- **Feature section icons** — match design system style
- **Empty state illustrations** — consistent with brand
- Generate ALL in one batch for visual consistency

### 5.3 Marketing Illustrations

Use nova-canvas for:
- Hero section artwork
- Feature showcase illustrations
- Onboarding step graphics
- Error/404 page illustrations

Include theme color palette in all nova-canvas prompts.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Pricing/Paywall Page Creation

If pricing page is missing (but billing package configured by `init`):

Build pricing page using:
- `Card` components for plan tiers
- Feature comparison table
- Toggle for monthly/annual pricing
- Social proof elements ("X teams using this plan")
- FAQ accordion section
- Animated transitions on plan selection
- Design tokens for consistent styling

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

Build paywall/upgrade gate component:
- Inline upgrade prompts for gated features
- Modal upgrade flow with plan comparison
- Success celebration animation on upgrade

## Step 7: Verify

Run `turbo build` to ensure all new code compiles. Preview in dev server. Report what was created.
