# Astro Create

> **Design system:** the anti-AI-slop rulebook, token taxonomy and visual-strategy system are
> platform-neutral and live in `premium-core/references/design/` — read `principles.md` before writing UI, `tokens.md` for the
> token contract, `strategies.md` to pick a visual direction, and `premium-core/references/design/adapters/web.md` for how each
> maps to this platform.


Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 1: Detection

Scan the project using `references/astro/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

Present what needs creation:
```
Creative elements to build:

  design-tokens: ✗ No custom Tailwind v4 theme — need palette + tokens
  components:    ✗ No component split (Astro static + React islands)
  typography:    ✗ No custom fonts
  icons:         ✗ No custom assets
  monetization:  ✗ No paywall view (billing configured by init)

Create all? Or pick areas: [design, components, typography, icons, paywall]
```

## Step 2: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 BM25 Design Search

Run BM25 design search with the product description to find relevant design inspiration and patterns. Use results to inform palette and layout decisions.

### 2.2 Theme Selection

Use `npx skills use obra/superpowers@brainstorming` + thinking-graph to choose direction:
- Color palette (light + dark mode)
- Brand personality → color/typography mood
- Content density (spacious blog vs compact dashboard)

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.3 Apply Tailwind v4 Theme Tokens

Update `src/styles/app.css` with chosen palette:
```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(/* chosen values */);
  --color-primary-foreground: oklch(/* ... */);
  --color-secondary: oklch(/* ... */);
  --color-accent: oklch(/* ... */);
  --color-background: oklch(/* ... */);
  --color-surface: oklch(/* ... */);
  --color-foreground: oklch(/* ... */);
  --color-muted: oklch(/* ... */);
  --color-muted-foreground: oklch(/* ... */);
  --color-destructive: oklch(/* ... */);
  --color-border: oklch(/* ... */);
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
}
```

### 2.4 Configure DaisyUI 5 + Tailwind UI + Framer Motion

Install DaisyUI (CSS-only component classes). The current stable line is DaisyUI 5, so use `@latest` in docs rather than pinning the marketing copy to a specific patch:
```bash
npm install daisyui@latest
```

Add DaisyUI as a Tailwind plugin in `src/styles/app.css`:
```css
@plugin "daisyui";
```

Configure DaisyUI theme to match Tailwind v4 `@theme` tokens. DaisyUI 5 is pure CSS — it works in both `.astro` and `.tsx` files with zero JavaScript overhead.

For complex interactive patterns (dropdowns, comboboxes, dialogs, popovers), install Tailwind UI headless components:
```bash
npm install @headlessui/react
```

For animations inside React islands:
```bash
npm install framer-motion
```

**Critical rules:**
- DaisyUI 5 classes (btn, card, badge, etc.) can be used everywhere — `.astro` files and React islands — since they are CSS-only
- Tailwind UI headless components (`@headlessui/react`) go ONLY inside React islands with `client:*` directives
- Framer Motion animations go ONLY inside React islands
- Never import `@headlessui/react` or `framer-motion` in `.astro` files

See `references/shared/design-system.md` for token integration.

## Step 3: Component Split

Use component references as the foundation. If the user has a Tailwind UI license, ask them for the matching components from their own copy; this marketplace does not include any. Otherwise build from DaisyUI 5 and Headless UI. Pick by what's being built:

- **Marketing pages** (landing, pricing, heroes, CTAs): Tailwind UI "Marketing"
- **App UI** (dashboards, forms, tables, sidebars): Tailwind UI "Application UI"
- **Ecommerce** (product pages, carts, checkout): Tailwind UI "Ecommerce"

Read the matching reference, if there is one, then split into Astro static + React islands:

Before adapting any reference, write down what to keep, simplify, and remove. Do not port every section from the source kit.

### 3.1 Astro Static Components (zero JS)

Convert presentational Tailwind UI references to `.astro` files in `src/components/astro/`:
- `className` → `class`, remove `export default function`, remove `'use client'`
- Apply project `@theme` design tokens (replace default colors)
- Layer DaisyUI 5 semantic classes where they simplify
- No JavaScript shipped
- Prefer simpler static markup over decorative wrappers and unnecessary cards

### 3.2 React Island Components (interactive)

Keep interactive Tailwind UI references as `.tsx` in `src/components/react/`:
- Components using `useState`, `@headlessui/react`, or event handlers stay as React islands
- Mount with appropriate `client:*` directive (`client:load`, `client:visible`, `client:idle`, `client:media`)
- Add Framer Motion only where it improves state changes, hierarchy, or orientation
- DaisyUI classes for styling, Headless UI for behavior

### 3.3 Framer Motion in Islands Only

Framer Motion only inside React islands:
```tsx
// Inside a React island component
import { motion } from 'framer-motion';

export function AnimatedCard({ children }) {
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{children}</motion.div>;
}
```

Page-level transitions use Astro's View Transitions API (zero JS).

## Step 4: Typography Creation

If `typography` is missing:

1. Use `google-font-downloader` skill to download fonts
2. Place font files in `public/fonts/`
3. Register in CSS:
```css
@font-face {
  font-family: 'CustomFont';
  src: url('/fonts/CustomFont-Regular.woff2') format('woff2');
  font-weight: 400;
  font-display: swap;
}
```
4. Update Tailwind theme with font family
5. Apply to base layout

**Research integration:** If design-inspiration research exists, suggest fonts matching competitor quality and category tone.

## Step 5: Icon + Asset Creation

If icons/assets are missing:

### 5.1 UI Icons
Use better-icons MCP — choose ONE icon collection for consistency across the site.

### 5.2 Brand Assets
Use Bedrock Image MCP for custom brand artwork. See `references/shared/nova-assets.md` or generate:
- Logo / wordmark
- Hero illustrations
- OG images for social sharing
- Empty state illustrations
- Error page artwork

Include theme color palette in all Bedrock Image prompts.

### 5.3 Favicon + PWA Icons
Generate favicon set: `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`.

**No emojis.** Never use emojis anywhere in the UI.

## Step 6: Paywall Creation

If paywall view is missing (but billing is configured by `init`):

Build paywall as a React island (since it needs Stripe interactivity):

Create `src/components/react/PricingCards.tsx`:
- Plan comparison cards using DaisyUI card + badge classes
- Feature checklist per tier
- Stripe checkout trigger via Astro Action
- Social proof elements
- Animated highlight on recommended plan only if it helps comparison clarity

Mount in `.astro` page:
```astro
---
import PricingCards from '../components/react/PricingCards';
---
<PricingCards client:visible />
```

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

## Step 7: Humanize All Copy

Invoke `npx skills use blader/humanizer@humanizer` on all AI-generated copy — onboarding, empty states, error messages, CTAs, marketing pages. Run AFTER writing copy, BEFORE finalizing design.

## Step 8: Verify

Run `npm run build` to ensure all new code builds. Verify static pages ship zero JS. Preview key pages with `npm run preview`. Report what was created.
