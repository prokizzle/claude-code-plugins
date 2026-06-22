# Astro Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are web/framework-specific overlays plus existing areas.

When running an audit, load the shared base FIRST, then apply these overlays.

## Area: infra

**Primary signals:**
- `glob **/astro.config.mjs` or `**/astro.config.ts` — Astro project definition
- `glob **/package.json` — Node.js project exists
- `grep "@astrojs/react" package.json` — React integration
- `grep "@astrojs/vercel" package.json` — Vercel adapter

**Quality signals:**
- Run `npm run build` or `astro build` → exit code 0
- `grep "@astrojs/sitemap" package.json` — sitemap integration
- `grep "@astrojs/tailwind\|tailwindcss" package.json` — Tailwind integration
- `grep "@clerk/astro" package.json` — auth integration
- `glob **/vercel.json` or `.vercel/` — Vercel linked

**Status:**
- ✗ No `astro.config.mjs` AND no Astro deps in package.json
- ⚠ Astro project exists but build fails or missing core integrations
- ✓ `astro build` succeeds, core integrations configured

## Area: output-mode

**Primary signals:**
- `grep "output:" astro.config.mjs` — output mode declared
- Check value: `static`, `server`, or `hybrid`

**Quality signals:**
- `static` appropriate for content-only sites
- `server` appropriate for dynamic apps with auth/API
- `hybrid` appropriate for mixed (content pages + app sections)
- Adapter matches output mode (`@astrojs/vercel` for server/hybrid)

**Status:**
- ✗ No output mode specified (defaults to static)
- ⚠ Output mode set but adapter missing or mismatched
- ✓ Output mode + adapter correctly configured for use case

## Area: content-collections

**Primary signals:**
- `glob **/src/content/config.ts` or `**/src/content/config.mjs` — content config
- `glob **/src/content/**/*.md` or `**/*.mdx` — content files
- `grep "defineCollection\|z\.object" src/content/config.ts` — typed schemas

**Quality signals:**
- `grep "getCollection\|getEntry" --include="*.astro" --include="*.ts"` — collection API usage
- Check: all collections have Zod schemas defined
- Check: no untyped content in `src/content/`

**Status:**
- ✗ No `src/content/config.ts`, no content directory
- ⚠ Content exists but schemas missing or incomplete
- ✓ Typed schemas for all collections, `getCollection()` used correctly

## Area: islands-hydration

**Primary signals:**
- `grep -r "client:load\|client:visible\|client:idle\|client:only\|client:media" --include="*.astro"` — island directives
- `glob **/src/components/**/*.tsx` or `**/*.jsx` — React island components
- `glob **/src/components/**/*.astro` — Astro static components

**Quality signals:**
- Count: `client:load` vs `client:visible` vs `client:idle` ratio
- Check: no `client:load` on below-fold components
- Check: no `client:*` on components that could be pure `.astro`
- `grep -r "client:load" --include="*.astro"` — should be minimal (above-fold interactive only)
- Check: `.astro` component count >> `.tsx` component count (static-first principle)

**Status:**
- ✗ No island directives, all content is static OR all React with no `.astro` files
- ⚠ Islands used but over-hydrated (`client:load` on everything, React for static content)
- ✓ Deliberate hydration: `.astro` for static, React only for interactive, correct directive per position

## Area: view-transitions

**Primary signals:**
- `grep -r "ViewTransitions\|astro:transitions" --include="*.astro"` — View Transitions import
- `grep -r "transition:name\|transition:animate" --include="*.astro"` — per-element transitions

**Quality signals:**
- Check: `<ViewTransitions />` in base layout `<head>`
- Check: named transitions on key elements (hero images, headings)
- Check: no flicker on navigation

**Status:**
- ✗ No `ViewTransitions` import anywhere
- ⚠ ViewTransitions imported but no per-element `transition:name` usage
- ✓ ViewTransitions in layout + named transitions on key elements

## Area: astro-actions

**Primary signals:**
- `glob **/src/actions/*.ts` or `**/src/actions/index.ts` — Astro Actions
- `grep "defineAction" --include="*.ts"` — action definitions
- `grep "actions\." --include="*.astro" --include="*.tsx"` — action invocations

**Quality signals:**
- Check: actions use Zod input validation
- Check: actions delegate to service layer (not inline business logic)
- Check: error handling with `ActionError`

**Status:**
- ✗ No `src/actions/` directory
- ⚠ Actions exist but no input validation or inline business logic
- ✓ Typed actions with Zod validation, delegating to services

## Area: trpc

**Primary signals:**
- `grep "@trpc/server\|@trpc/client" package.json` — tRPC dependency
- `glob **/src/pages/api/trpc/**` or `**/src/lib/trpc/**` — tRPC router files
- `grep "createTRPCRouter\|publicProcedure\|protectedProcedure" --include="*.ts"` — router definitions

**Quality signals:**
- Check: procedures delegate to service layer
- Check: input validation with Zod
- Check: error handling with TRPCError

**Status:**
- ✗ No tRPC dependency or router files
- ⚠ tRPC installed but routers have inline logic or missing validation
- ✓ tRPC routers with Zod validation, service-layer delegation

## Area: design-tokens

**Primary signals:**
- `grep -r "daisyui" package.json` — DaisyUI 5 installed
- `grep -r "@headlessui/react" package.json` — Tailwind UI headless installed
- `grep -r "framer-motion" package.json` — Framer Motion installed
- `glob **/tailwind.config.*` or `**/app.css` — Tailwind v4 config with theme tokens
- `grep "@theme\|--color-\|--radius\|--font-" --include="*.css"` — CSS custom properties
- `grep "@plugin.*daisyui" --include="*.css"` — DaisyUI plugin registered

**Quality signals:**
- Check: DaisyUI 5 classes used for static components (CSS-only, works in `.astro` and `.tsx`)
- Check: Tailwind UI headless components (`@headlessui/react`) used ONLY inside React islands (`.tsx`), never in `.astro` files
- Check: Framer Motion used ONLY inside React islands (`.tsx`), never in `.astro` files
- Count: hardcoded color values vs token references in `.astro` and `.tsx` files
- Check: Tailwind v4 `@theme` block defines semantic tokens
- Check: DaisyUI theme configured to match Tailwind v4 tokens
- Check: dark mode tokens defined

**Status:**
- ✗ No Tailwind theme tokens, no DaisyUI 5, system defaults
- ⚠ Tailwind present but hardcoded values; Tailwind UI headless or Framer Motion used outside islands
- ✓ Tailwind v4 theme tokens + DaisyUI 5 + Tailwind UI headless in islands only + Framer Motion in islands only + dark mode

## Area: typography

**Primary signals:**
- `grep "google-font-downloader\|@fontsource" package.json` — custom font source
- `glob **/public/fonts/**` or `**/src/styles/fonts/**` — font files present
- `grep "@font-face" --include="*.css"` — font registration

**Quality signals:**
- Count: system font vs custom font usage
- Check: font-display: swap for performance
- Check: subset fonts (latin only if applicable)

**Status:**
- ✗ System font only, no font files
- ⚠ Fonts present but not optimized (no swap, no subsetting)
- ✓ Custom fonts + font-display: swap + subsetting + type scale

## Area: copy

**Primary signals:**
- `grep -r "\"[A-Z]" --include="*.astro" --include="*.tsx"` — inline string literals
- `glob **/src/content/**/*.md` — content files

**Quality signals:**
- Run AI-ism scan (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection patterns)
- Count flagged strings

**Status:**
- ✗ No app copy written yet
- ⚠ Copy exists but AI-isms detected
- ✓ Humanizer has run, zero AI-isms

## Area: monetization

**Primary signals:**
- `grep "stripe" package.json` — Stripe dependency
- `glob **/src/lib/billing/**` — billing abstraction
- `grep "checkout\|subscription\|createCheckoutSession" --include="*.ts"` — payment flow
- `grep -r "PaywallView\|PricingCard\|UpgradeModal" --include="*.tsx" --include="*.astro"` — paywall UI

**Quality signals:**
- Check: webhook handler for `checkout.session.completed`
- Check: entitlement checking middleware or utility
- Check: billing abstraction (not direct Stripe calls in pages)

**Status:**
- ✗ No Stripe, no billing code
- ⚠ Stripe installed but no abstraction or incomplete webhook handling
- ✓ Billing abstraction + webhooks + paywall + entitlement checks

## Area: security

**Primary signals:**
- `grep -r "sk_live\|api_key\|secret.*=.*['\"]" --include="*.ts" --include="*.mjs"` — hardcoded secrets
- `glob **/.env.local` or `**/.env` — env files exist (should be in .gitignore)
- `grep "CORS\|cors" astro.config.mjs` — CORS configuration
- `grep "@upstash/ratelimit\|rate-limit\|ratelimit" package.json` — rate limiting

**Quality signals:**
- Check: `.env*` in `.gitignore`
- Check: no secrets in source code
- Check: rate limiting on API routes
- Check: CORS configured for API endpoints

**Status:**
- ✗ Secrets hardcoded in source; no rate limiting
- ⚠ Env vars used but no rate limiting or CORS misconfigured
- ✓ Env-based secrets + rate limiting + CORS configured

## Area: seo

**Primary signals:**
- `grep "@astrojs/sitemap" package.json` — sitemap integration
- `glob **/robots.txt` or `**/public/robots.txt` — robots file
- `grep "og:title\|og:image\|meta.*description" --include="*.astro"` — meta tags

**Quality signals:**
- Check: every page has `<title>` and `<meta name="description">`
- Check: dynamic OG images generated
- Check: structured data (JSON-LD) on key pages
- Check: canonical URLs set

**Status:**
- ✗ No sitemap, no meta tags, no robots.txt
- ⚠ Some meta tags but inconsistent; missing sitemap or robots.txt
- ✓ Full SEO: sitemap + robots + meta + OG + structured data + canonicals

## Area: observability

**Primary signals:**
- `grep "@sentry/astro" package.json` — Sentry integration
- `grep "posthog\|@posthog" package.json` — PostHog analytics
- `grep "@vercel/analytics\|@vercel/speed-insights" package.json` — Vercel analytics

**Quality signals:**
- Check: Sentry DSN configured via env var
- Check: error boundaries wrap key components
- Check: custom events tracked for business metrics

**Status:**
- ✗ No monitoring, no analytics
- ⚠ Sentry installed but no custom events or PostHog missing
- ✓ Sentry + PostHog + Vercel Analytics + custom business events

## Area: inngest

**Primary signals:**
- `grep "inngest" package.json` — Inngest dependency
- `glob **/src/inngest/**` or `**/src/lib/inngest/**` — Inngest functions
- `grep "createFunction\|inngest.send" --include="*.ts"` — function definitions

**Quality signals:**
- Check: event-driven patterns (not just cron)
- Check: error handling and retries configured
- Check: Inngest dev server configured for local development

**Status:**
- ✗ No Inngest dependency or function files
- ⚠ Inngest installed but minimal functions or no error handling
- ✓ Inngest functions with events + cron + error handling + dev server

## Area: cms

**Primary signals:**
- `grep "contentful\|sanity\|storyblok\|keystatic\|tina" package.json` — CMS dependency
- Check `references/astro/cms-content-link.md` for configured CMS
- `grep "preview\|draft" astro.config.mjs` — preview mode

**Quality signals:**
- Check: preview/draft mode configured
- Check: content webhook for rebuild triggers
- Check: content validation pipeline

**Status:**
- ✗ No CMS dependency, Content Collections only
- ⚠ CMS installed but no preview mode or missing webhooks
- ✓ CMS + preview mode + webhooks + content validation

## Area: astro-antipatterns

### What to check
- `client:load` on components that could be static `.astro` files
- React/Vue/Svelte components for content that has no interactivity
- Islands with `client:visible` on above-the-fold content (should be `client:load` or static)
- Missing `transition:animate` on View Transitions-eligible pages
- Fetching data in client-side JS when Astro content collections or `Astro.glob()` would work

### Status grades
- ✗ Astro antipatterns detected: [count]
- ✓ Idiomatic Astro usage — static-first, islands only where needed

## Area: ai-ui-patterns

### What to check
Same as Next.js `ai-ui-patterns` area — the "AI demo app" look is framework-agnostic. Apply all the same checks (SaaS template order, Tailwind soup, magic numbers, missing states, div soup, etc.)

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
Same as Next.js `web-accessibility-antipatterns` area. Apply all checks.

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
