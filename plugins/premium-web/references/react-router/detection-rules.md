# React Router v7 Detection Rules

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
- `glob **/react-router.config.ts` — React Router v7 framework config
- `glob **/vite.config.ts` — Vite bundler config
- `grep -r "reactRouter\|@react-router/dev" vite.config.ts` — RR7 Vite plugin registered
- `glob **/app/root.tsx` — root layout file

**Quality signals:**
- `grep -r "ssr.*true\|serverBundles\|prerender" react-router.config.ts` — SSR/prerender configured
- `grep -r "tsconfigPaths\|inspect" vite.config.ts` — Vite enhancements present
- Run `vite build` → exit code 0
- Check `app/routes.ts` exists and exports route config

**Status:**
- ✗ No `react-router.config.ts`, no `vite.config.ts`
- ⚠ Config files exist but RR7 plugin not registered or `app/routes.ts` missing
- ✓ Both configs present, RR7 plugin registered, `app/routes.ts` defined, build succeeds

## Area: architecture

**Primary signals:**
- `grep -r "export.*loader\|export.*action" --include="*.tsx" --include="*.ts" app/routes/` — loader/action exports
- `glob **/app/routes/` — routes directory exists
- `grep -r "useLoaderData\|useActionData" --include="*.tsx"` — RR7 data hooks in use

**Quality signals:**
- `grep -r "fetch\|axios" --include="*.tsx" app/routes/` — client-side fetching in route components (bad)
- `grep -r "export async function loader\|export async function action" app/routes/**/*.tsx` — consistent pattern
- Check: routes organized by feature, not flat file list
- Check: service layer called from loaders, not inline DB queries

**Status:**
- ✗ No loader/action exports; flat file structure with client-side fetching
- ⚠ Some route modules use loaders but pattern is inconsistent; logic mixed into components
- ✓ Consistent loader/action pattern across all routes; route modules organized by feature; service layer in loaders

## Area: design-tokens

**Primary signals:**
- `grep -r "@theme\|--color-\|--radius-\|--spacing-" --include="*.css"` — Tailwind v4 CSS design tokens
- `grep -r "daisyui\|@daisyui" package.json` — DaisyUI 5 installed
- `grep -r "@import.*tailwindcss\|@tailwind" --include="*.css"` — Tailwind v4 CSS import

**Quality signals:**
- `grep -r "bg-blue-500\|text-red-600\|border-gray" --include="*.tsx"` — hardcoded Tailwind colors (bad)
- `grep -r "style={{" --include="*.tsx"` — inline styles (bad)
- Check: `@theme` block defines brand colors, radius, spacing
- Check: DaisyUI theme variables override defaults via `@plugin "daisyui"`

**Status:**
- ✗ No Tailwind v4 `@theme` block; no DaisyUI; default or raw styles only
- ⚠ Tailwind present but no custom `@theme`; hardcoded colors in components
- ✓ Custom `@theme` with brand tokens; DaisyUI 5 integrated; no hardcoded colors

## Area: typography

**Primary signals:**
- `grep -r "font-family\|--font-\|fontFamily" --include="*.css" --include="*.ts"` — font CSS variables or config
- `glob **/public/fonts/*.woff2 **/app/styles/fonts/*` — self-hosted font files
- `grep -r "fontsource\|@fontsource" package.json` — Fontsource packages installed

**Quality signals:**
- Check: fonts loaded via `<link rel="preload">` in root.tsx or via Fontsource (not CDN `<link>` tags)
- Check: `font-display: swap` configured
- Check: typography scale defined in `@theme` (heading, body, caption sizes)
- Check: font-family tokens referenced via Tailwind classes, not inline styles

**Status:**
- ✗ System fonts only; no custom fonts loaded
- ⚠ Google Fonts loaded via CDN `<link>` tag; no typography scale in design tokens
- ✓ Self-hosted or Fontsource fonts; typography scale in `@theme`; consistent usage via Tailwind

## Area: components

**Primary signals:**
- `glob **/app/components/` — shared component directory
- `grep -r "export.*function\|export default function" app/components/**/*.tsx` — exported components
- Check: components use design token classes, not hardcoded values

**Quality signals:**
- Count: components referencing raw Tailwind colors vs token classes
- Check: component folder organized by domain (ui/, forms/, layout/, etc.)
- Check: index barrel files for clean imports
- Check: components accept typed props, not `any`

**Status:**
- ✗ No shared component directory; UI repeated inline across routes
- ⚠ Some shared components but no organizational system; inconsistent token usage
- ✓ Organized component library with design tokens; domain-grouped; typed props throughout

## Area: auth

**Primary signals:**
- `grep -r "clerk\|@clerk/remix\|@clerk/react-router" package.json` — Clerk SDK
- `grep -r "supabase.*auth\|createClient" package.json` — Supabase auth
- `grep -r "firebase/auth\|getAuth" package.json` — Firebase auth
- `grep -r "getAuth\|currentUser\|requireUser" app/routes/**/*.tsx` — auth calls in loaders

**Quality signals:**
- Check: auth check happens in `loader`, not in component body
- Check: unauthenticated loaders return `redirect("/login")`, not throw
- Check: protected routes share a layout route with auth guard loader
- Check: user session available via `loader` context, not client-only hook

**Status:**
- ✗ No auth SDK installed; no session handling
- ⚠ Auth SDK present but guards implemented client-side; no loader-level protection
- ✓ Clerk/Supabase/Firebase auth with loader-level guards; protected layout routes; server-side session

## Area: data

**Primary signals:**
- `grep -r "drizzle-orm\|drizzle-kit" package.json` — Drizzle ORM installed
- `grep -r "@neondatabase/serverless\|neon" package.json` — Neon database driver
- `glob **/app/db/ **/drizzle.config.ts` — DB config and schema directory
- `grep -r "export.*schema\|pgTable\|sqliteTable" app/db/**/*.ts` — schema definitions

**Quality signals:**
- Check: DB calls only in loaders/actions, never in component body
- Check: service layer in `app/services/` or `app/db/queries/` — not raw queries in route files
- Check: `drizzle.config.ts` references schema and migration output directory
- Run `drizzle-kit generate` → exit code 0

**Status:**
- ✗ No database dependency; data fetched from external API only or hardcoded
- ⚠ Drizzle config exists but no service layer; raw queries scattered in route loaders
- ✓ Drizzle + Neon + service layer; all DB access via services called from loaders

## Area: payments

**Primary signals:**
- `grep -r "stripe\|Stripe\|STRIPE_" package.json` — Stripe SDK installed
- `grep -r "stripe\.checkout\|stripe\.subscriptions\|stripe\.webhooks" --include="*.ts"` — Stripe API calls
- `glob **/app/routes/webhooks.stripe.tsx **/app/routes/api.stripe-webhook.tsx` — webhook route

**Quality signals:**
- Check: Stripe secret key accessed only in loaders/actions, never client-side
- Check: webhook handler verifies `stripe.webhooks.constructEvent` signature
- Check: `checkout.session.completed` and `customer.subscription.*` events handled
- Check: paywall enforced via loader redirect, not client-side conditional render

**Status:**
- ✗ No Stripe dependency; no pricing or checkout flow
- ⚠ Stripe dependency present but no webhook handler route; or checkout exists without subscription management
- ✓ Stripe with action-based webhooks; signature verification; loader-enforced paywall; subscription lifecycle handled

## Area: observability

**Primary signals:**
- `grep -r "@sentry/react-router\|@sentry/remix\|Sentry\.init" --include="*.ts" --include="*.tsx"` — Sentry SDK
- `grep -r "posthog\|PostHog\|VITE_PUBLIC_POSTHOG" --include="*.ts" --include="*.env*"` — PostHog analytics
- `grep -r "sentryVitePlugin\|withSentryConfig" vite.config.ts` — Sentry source maps plugin

**Quality signals:**
- Check: Sentry `ErrorBoundary` or `handleError` export in `app/root.tsx`
- Check: PostHog `identify` called after successful auth in loader or effect
- Check: custom events tracked for checkout, signup, and key feature actions
- Check: source maps uploaded to Sentry via Vite plugin

**Status:**
- ✗ No Sentry; no analytics; errors untracked
- ⚠ Sentry installed but no `ErrorBoundary` integration in root; or analytics present without error tracking
- ✓ Sentry + PostHog + source maps; `ErrorBoundary` in root; custom event tracking for key flows

## Area: testing

**Primary signals:**
- `glob **/vitest.config.ts **/vitest.config.js` — Vitest config
- `glob **/playwright.config.ts **/playwright.config.js` — Playwright config
- `glob **/app/**/*.test.tsx **/app/**/*.spec.tsx` — test files exist

**Quality signals:**
- Check: Vitest coverage threshold set (≥80%)
- Check: loader and action functions have unit tests
- Check: Playwright tests cover auth flow, checkout flow, and critical user paths
- Run `vitest run --coverage` → coverage output present

**Status:**
- ✗ No Vitest config; no test files; no Playwright config
- ⚠ Vitest config exists but no tests written; or tests exist with no coverage thresholds
- ✓ Vitest + Playwright with coverage; loaders and actions tested; E2E covers critical flows

## Area: ci

**Primary signals:**
- `glob **/.github/workflows/*.yml **/.github/workflows/*.yaml` — GitHub Actions workflows
- `grep -r "vitest\|playwright\|tsc\|eslint" .github/workflows/` — test/lint/type-check steps

**Quality signals:**
- Check: CI runs on pull requests, not just main branch pushes
- Check: workflow includes type-check (`tsc --noEmit`), lint, unit tests, and E2E
- Check: build step verifies production bundle compiles successfully
- Check: test results reported as PR checks (not just logged)

**Status:**
- ✗ No `.github/workflows/` directory; no CI configured
- ⚠ GitHub Actions workflow exists but only runs build; tests and lint not included
- ✓ CI runs type-check, lint, Vitest, and Playwright on every PR; build verified; checks reported

## Area: copy

**Primary signals:**
- `grep -r "\".*\"" --include="*.tsx" app/routes/` — inline string literals in routes
- `grep -r "TODO\|placeholder\|Lorem ipsum\|coming soon" --include="*.tsx" -i` — placeholder text
- Check: marketing pages (landing, pricing, about) have real content

**Quality signals:**
- Run AI-ism scan (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection patterns)
- Count flagged strings containing: "leverage", "seamless", "revolutionize", "unlock", "empower", "robust", "cutting-edge"
- Check: hero headlines are specific and outcome-focused, not generic

**Status:**
- ✗ Placeholder text, Lorem ipsum, or TODO markers in user-facing routes
- ⚠ Real copy present but AI-isms detected; generic headlines; no brand voice
- ✓ Humanized, brand-voice copy; zero AI-isms; outcome-focused headlines

## Area: seo

**Primary signals:**
- `grep -r "export.*meta\|MetaFunction\|export const meta" --include="*.tsx" app/routes/` — RR7 meta exports
- `glob **/app/routes/sitemap[.]xml.tsx **/app/routes/robots[.]txt.tsx` — SEO route handlers
- `grep -r "application/ld+json\|json-ld\|JsonLd" --include="*.tsx"` — JSON-LD structured data

**Quality signals:**
- Check: every public route file exports a `meta` function with title and description
- Check: sitemap route generates dynamic URLs from DB or route config
- Check: `robots.txt` route disallows staging/admin paths
- Check: JSON-LD on landing page (`WebSite`), pricing page (`Product`), blog posts (`Article`)
- Check: Open Graph tags present in meta exports (`og:title`, `og:description`, `og:image`)

**Status:**
- ✗ No `meta` exports in route files; no sitemap route; no robots.txt route
- ⚠ Basic `meta` export on some routes but missing OG tags; no structured data; static sitemap
- ✓ `meta` exports on all public routes; dynamic sitemap; robots.txt; JSON-LD on key pages

## Area: react-router-antipatterns

### What to check
- Client-side `useEffect` data fetching instead of `loader` functions
- Form submission via `onSubmit` + `fetch` instead of `action` functions
- Missing `<Await>` for deferred data — blocking render on slow data
- `useNavigate()` for programmatic navigation where `<Link>` would work
- Route-level `ErrorBoundary` missing (falls through to root error)

### Status grades
- ✗ React Router antipatterns detected: [count]
- ✓ Idiomatic React Router v7 usage

## Area: ai-ui-patterns

### What to check
Same as Next.js `ai-ui-patterns` area. Apply all checks.

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
Same as Next.js `web-accessibility-antipatterns` area. Apply all checks.

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
