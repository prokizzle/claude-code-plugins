# Astro Audit

Platform-specific quality audit for Astro projects. Combines detection-based assessment with Astro-specific deep checks and cross-platform quality verification.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit islands` → hydration justification only
- `audit performance` → Core Web Vitals + Lighthouse only
- `audit seo` → SEO completeness only
- `audit content` → Content Collections validation only
- `audit security` → security checks only
- `audit` (no arg) → run everything

## Step 2: Run Detection

Scan all areas using `references/astro/detection-rules.md`. This gives the baseline ✗/⚠/✓ status for every area.

## Step 3: Astro-Specific Deep Checks

Beyond detection signals, run deeper Astro-specific audits:

### Project-Specific Troubleshooting via Auggie MCP

- Check `auggie mcp list` before inventing new troubleshooting workflows
- If a project-specific MCP tool is needed, prefer `auggie mcp add <name> ... --project` for shared repo config or `--local` for personal overrides
- Prefer `${workspaceFolder}` in MCP command args or URLs so the server runs against the active repo
- Use Auggie MCP when the failure requires repo-local runtime/log insight beyond what Astro, Vite, or provider CLIs reveal

### Zero-JS Verification

The most critical Astro audit. For every page that should be static:
1. Run `npm run build` and inspect `dist/` output
2. Check HTML files for `<script>` tags (analytics/tracking excluded)
3. Check for unexpected JS bundles in `dist/_astro/`
4. Every content page (blog posts, docs, marketing) MUST ship zero JS
5. Only pages with React islands should have JS bundles

Report:
```
Zero-JS Audit:
  /                    → ✓ 0 KB JS (static)
  /blog/post-1         → ✓ 0 KB JS (static)
  /pricing             → ✓ 12 KB JS (PricingCards island — justified)
  /about               → ✗ 45 KB JS — ContactForm uses client:load, should be client:visible
  /blog/post-2         → ✗ 8 KB JS — SocialShare island not justified, convert to .astro
```

### Island Hydration Justification

For every `client:*` directive found:
1. Document which component and which directive
2. Assess: does this component NEED client-side JS?
3. Assess: is the directive appropriate for its position (above/below fold)?
4. Flag: any component that could be pure `.astro` instead

### Content Collections Validation

1. Verify `src/content/config.ts` exists with Zod schemas
2. Check: every collection directory has a matching schema
3. Run `astro check` for type errors in content
4. Verify: all `getCollection()` and `getEntry()` calls match defined collections
5. Check: no untyped content files outside defined collections

### Core Web Vitals + Lighthouse

Run Lighthouse audit (if available) or check build output:
- **LCP** < 2.5s — largest contentful paint
- **INP** < 200ms — interaction to next paint
- **CLS** < 0.1 — cumulative layout shift
- Check: images have explicit width/height
- Check: fonts use `font-display: swap`
- Check: above-fold content is static (no hydration delay)

### SEO Audit

1. Every page has `<title>` and `<meta name="description">`
2. `@astrojs/sitemap` generates valid `sitemap.xml`
3. `robots.txt` exists and is correct
4. OG images set for all public pages
5. Structured data (JSON-LD) on key pages
6. Canonical URLs set
7. No duplicate titles or descriptions

### View Transitions Audit

1. `<ViewTransitions />` in base layout `<head>`
2. Key elements have `transition:name` for smooth navigation
3. No visual flicker during page transitions
4. Back/forward navigation works correctly
5. View Transitions do not break island hydration

### Design Token Audit

1. Count hardcoded color values in `.astro` and `.tsx` files
2. Verify Tailwind v4 `@theme` tokens defined
3. Check dark mode coverage
4. Verify DaisyUI 5 classes used correctly (CSS-only in `.astro`, Tailwind UI headless + Framer Motion in React islands only)

### Generic Web UI Audit

1. Flag card/bento overuse where simpler layout would communicate better
2. Flag faux dashboard patterns on products that are not actually dashboard-led
3. Check Tailwind UI references were adapted rather than copied section-for-section
4. Flag decorative gradients, blur, and glow carrying too much of the visual identity
5. Verify motion density matches the product posture and respects content hierarchy
6. Ask: if color were removed, would the screen still feel intentional?

### Build Audit

- `npm run build` → exit code 0
- `astro check` → no type errors
- Check for build warnings
- Verify output size is reasonable

## Step 4: Cross-Platform Checks

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (audit mode) for shared checks:
- Copy quality (AI-isms)
- General security patterns
- Accessibility (WCAG 2.1 AA)
- General best practices

## Step 5: Research Comparison

If `.premium/research/` exists, add competitive context:
- Performance vs competitor Lighthouse scores
- Feature parity vs competitor offerings
- Design quality vs category standards

## Step 6: Present Report

```
Astro Audit Report
═══════════════════

Zero-JS:            ✓ 12/14 pages ship zero JavaScript
  → /about has unnecessary island — convert SocialLinks to .astro
  → /contact: ContactForm client:load → change to client:visible
Islands:            ⚠ 2/8 islands could be .astro components
  → SocialLinks.tsx, NewsletterBadge.tsx
Content Collections:✓ All 3 collections typed, schemas valid
Core Web Vitals:    ✓ LCP 1.2s, INP 89ms, CLS 0.02
SEO:                ⚠ 3 pages missing meta descriptions
  → /terms, /privacy, /changelog
View Transitions:   ✓ Working, no flicker, 5 named transitions
Design Tokens:      ✓ Tailwind v4 tokens, dark mode, DaisyUI 5 theme, Tailwind UI in islands
Typography:         ✓ Inter font, swap, subsetting
Copy:               ⚠ 4 AI-isms detected
  → Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)
Monetization:       ✓ Stripe + paywall + webhooks
Security:           ✓ Env-based secrets, rate limiting, CORS
Observability:      ⚠ Sentry configured, PostHog missing
Build:              ✓ astro build succeeds (0 warnings)

Overall: 8/12 passing, 4 warnings, 0 failing

Recommendations:
  run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (refactor mode) islands     → convert 2 unnecessary islands
  run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (refactor mode) islands     → fix client:load on ContactForm
  run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (audit mode) seo            → confirm the remaining SEO surface, then add meta descriptions to the missing pages
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)                       → fix 4 AI-isms
```
