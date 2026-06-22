# Next.js Detection Rules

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
- `glob **/turbo.json` — Turborepo configuration
- `glob **/next.config.*` — Next.js config exists
- `glob **/apps/web/` — monorepo app directory
- `glob **/packages/` — shared packages directory
- `glob **/vercel.json` — Vercel deployment config

**Quality signals:**
- Run `turbo build` → exit code 0
- Run `vercel env pull` → `.env.local` populated
- `grep "workspace" package.json` — workspaces configured
- Check `packages/api`, `packages/db`, `packages/ui`, `packages/billing`, `packages/email`, `packages/notifications` exist

**Status:**
- ✗ No `turbo.json`, single-app project with no monorepo structure
- ⚠ Turborepo exists but missing key packages; `turbo build` fails
- ✓ Full Turborepo with all packages; build succeeds; Vercel linked

## Area: architecture

**Primary signals:**
- `grep -r "createTRPCRouter\|createCallerFactory\|trpc" --include="*.ts"` — tRPC API layer
- `glob **/packages/api/` — API package exists
- `grep -r "drizzle\|DrizzleProvider" --include="*.ts"` — Drizzle ORM usage
- `glob **/packages/db/` — database package exists

**Quality signals:**
- `grep -r "export async function" apps/web/app/**/route.ts` — logic in route handlers (bad)
- `grep -r "prisma\.\|db\.\|drizzle\." apps/web/app/**/*.tsx` — DB calls in components (bad)
- Check: service layer pattern (`grep -r "Service\|service" packages/api/src/`)
- Check: server actions use service layer, not direct DB calls

**Status:**
- ✗ No API layer, logic in route handlers or components
- ⚠ tRPC or API routes exist but business logic scattered; no service layer
- ✓ tRPC + service layer; all business logic in services; route handlers thin

## Area: multi-tenant

**Primary signals:**
- `grep -r "tenantId\|tenant_id\|organizationId\|org_id" --include="*.ts"` — tenant awareness
- `grep -r "RLS\|row.level\|.where.*tenantId" --include="*.ts"` — row-level isolation
- `grep -r "currentOrg\|activeOrganization" --include="*.ts"` — Clerk org usage

**Quality signals:**
- Check: all DB queries scoped to tenant
- Check: middleware validates tenant context
- Check: no cross-tenant data leaks in API routes

**Status:**
- ✗ No tenant awareness in codebase
- ⚠ Tenant column exists but not enforced on all queries; no middleware scoping
- ✓ RLS or middleware-enforced tenant isolation; all queries scoped

## Area: design-tokens

**Primary signals:**
- `glob **/packages/ui/` — UI component library package
- `grep -r "@theme\|--color-\|--radius-\|--spacing-" --include="*.css"` — CSS design tokens
- `grep -r "daisyui\|@daisyui" package.json` — DaisyUI 5 installed
- `grep -r "tailwindui\|@headlessui" package.json` — Tailwind UI / Headless UI installed

**Quality signals:**
- `grep -r "bg-blue-500\|text-red-600\|border-gray" --include="*.tsx"` — hardcoded Tailwind colors (bad)
- `grep -r "style={{" --include="*.tsx"` — inline styles (bad)
- Check: custom CSS variables defined in `globals.css` or theme file
- Check: consistent use of design tokens via `cn()` utility

**Status:**
- ✗ No component library; default DaisyUI 5 or raw Tailwind
- ⚠ Some custom tokens but hardcoded colors remain; no shared UI package
- ✓ Full token system in `packages/ui`; views use tokens, not raw colors

## Area: typography

**Primary signals:**
- `grep -r "next/font\|localFont\|Google.*Font" --include="*.ts" --include="*.tsx"` — font loading
- `grep -r "font-family\|--font-" --include="*.css"` — font CSS variables
- `glob **/fonts/*.woff2 **/fonts/*.ttf **/fonts/*.otf` — font files

**Quality signals:**
- Check: `next/font` used (not CDN `<link>` tags)
- Check: font-display swap configured
- Check: typography scale defined (heading, body, caption sizes)

**Status:**
- ✗ System font only, no custom fonts loaded
- ⚠ Fonts loaded but via CDN; no typography scale; inconsistent sizing
- ✓ `next/font` + local files + typography scale + consistent usage

## Area: animations

**Primary signals:**
- `grep -r "framer-motion\|motion\|useAnimate\|AnimatePresence" --include="*.tsx"` — Framer Motion
- `grep -r "transition\|animate-\|@keyframes" --include="*.css"` — CSS animations
- `grep -r "useSpring\|useInView\|useScroll" --include="*.tsx"` — scroll animations

**Quality signals:**
- Check: reduced-motion media query respected (`prefers-reduced-motion`)
- Check: custom easing curves, not just `ease-in-out`
- Count: pages with loading/transition animations vs static

**Status:**
- ✗ No animation library; static page transitions only
- ⚠ Some CSS transitions but no orchestrated animations; no reduced-motion
- ✓ Framer Motion + page transitions + micro-interactions + reduced-motion

## Area: icons

**Primary signals:**
- `grep -r "lucide-react\|@radix-ui/react-icons\|heroicons" --include="*.tsx"` — icon library
- `glob **/icons/*.svg **/public/icons/*` — custom SVG icons
- Check: consistent icon library (not mixing multiple)

**Quality signals:**
- Count: icon libraries in use (should be 1 standard + custom brand)
- Check: custom brand icons for navigation and features
- Check: tree-shaking configured (not importing entire icon library)

**Status:**
- ✗ No icons or mixing 3+ icon libraries
- ⚠ Single library but no custom brand icons; nav uses generic icons
- ✓ One icon library for utility + custom brand icons for nav/features

## Area: copy

**Primary signals:**
- `grep -r "\".*\"" --include="*.tsx"` — inline string literals count
- `glob **/messages/*.json **/locales/*.json` — i18n files
- `grep -r "next-intl\|i18next\|react-intl" --include="*.ts"` — i18n library

**Quality signals:**
- Run AI-ism scan (see `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection patterns)
- Count flagged strings

**Status:**
- ✗ No app copy written yet
- ⚠ Copy exists but AI-isms detected
- ✓ Humanizer has run, zero AI-isms

## Area: monetization

**Primary signals:**
- `grep -r "stripe\|Stripe\|STRIPE_" --include="*.ts" --include="*.env*"` — Stripe integration
- `glob **/packages/billing/` — billing package exists
- `grep -r "PricingPage\|PaywallPage\|SubscriptionPage" --include="*.tsx"` — paywall UI
- `grep -r "checkout\.sessions\|subscriptions\.\|billingPortal" --include="*.ts"` — Stripe API usage

**Quality signals:**
- Check: webhook handler for `checkout.session.completed`, `customer.subscription.*`
- Check: entitlement checking middleware or server-side guard
- Check: billing portal link for subscription management
- Check: free trial support configured

**Status:**
- ✗ No Stripe, no billing package, no paywall
- ⚠ Stripe keys configured but no paywall; or paywall exists but no webhook handling
- ✓ Billing package + Stripe webhooks + paywall + entitlement checks + portal

## Area: observability

**Primary signals:**
- `grep -r "@sentry/nextjs\|Sentry\.init" --include="*.ts" --include="*.tsx"` — Sentry SDK
- `grep -r "posthog\|PostHog\|NEXT_PUBLIC_POSTHOG" --include="*.ts" --include="*.env*"` — PostHog analytics
- `grep -r "vercel/analytics\|vercel/speed-insights" --include="*.ts"` — Vercel observability

**Quality signals:**
- Check: Sentry error boundary wraps app
- Check: PostHog identify called on auth
- Check: custom events tracked for key user actions
- Check: source maps uploaded to Sentry

**Status:**
- ✗ No error tracking, no analytics
- ⚠ Sentry installed but not configured; or analytics but no error tracking
- ✓ Sentry + PostHog + Vercel Analytics + custom event tracking

## Area: security

**Primary signals:**
- `grep -r "NEXT_PUBLIC_.*SECRET\|NEXT_PUBLIC_.*KEY.*secret" --include="*.ts"` — secrets in client code (bad)
- `grep -r "rateLimit\|upstash.*ratelimit\|@upstash/ratelimit" --include="*.ts"` — rate limiting
- `grep -r "cors\|CORS\|Access-Control" --include="*.ts"` — CORS configuration
- `grep -r "csp\|Content-Security-Policy" --include="*.ts"` — CSP headers

**Quality signals:**
- Check: no secrets in `NEXT_PUBLIC_` env vars
- Check: API routes have rate limiting
- Check: CORS configured for API routes
- Check: security headers in `next.config` or middleware
- Check: input validation on all API routes (zod schemas)

**Status:**
- ✗ Secrets exposed in client code; no rate limiting; no CORS
- ⚠ Some security measures but gaps (e.g., rate limiting on some routes, not all)
- ✓ Rate limiting + CORS + CSP + input validation + no secret exposure

## Area: seo

**Primary signals:**
- `grep -r "generateMetadata\|metadata.*=\|MetadataRoute" --include="*.ts" --include="*.tsx"` — Next.js metadata API
- `glob **/app/sitemap.ts **/app/robots.ts` — SEO files
- `grep -r "generateStaticParams" --include="*.ts"` — static generation
- `grep -r "opengraph-image\|og\|ImageResponse" --include="*.tsx"` — OG images

**Quality signals:**
- Check: dynamic metadata on all public pages
- Check: structured data (JSON-LD) on key pages
- Check: canonical URLs configured
- Check: dynamic OG images, not static fallbacks

**Status:**
- ✗ No metadata API usage; no sitemap; no OG images
- ⚠ Static metadata only; sitemap exists but incomplete
- ✓ Dynamic metadata + sitemap + robots + OG images + structured data

## Area: cms

**Primary signals:**
- `grep -r "payload\|sanity\|tinacms\|contentlayer" --include="*.ts"` — CMS integration
- `grep -r "draftMode\|Draft\|preview" --include="*.ts"` — draft/preview mode
- `grep -r "Content Link\|vercel-content-link" --include="*.ts"` — Vercel Content Link

**Quality signals:**
- Check: draft mode handler exists
- Check: content revalidation configured (ISR or on-demand)
- Check: Content Link integration for visual editing (if Vercel)

**Status:**
- ✗ No CMS integration; content hardcoded
- ⚠ CMS connected but no draft mode; no revalidation
- ✓ CMS + draft mode + revalidation + Content Link

## Area: events

**Primary signals:**
- `grep -r "inngest\|Inngest\|createFunction" --include="*.ts"` — Inngest event bus
- `grep -r "cron\|schedule\|interval" --include="*.ts"` — scheduled tasks
- `grep -r "webhook\|handleWebhook" --include="*.ts"` — webhook handlers

**Quality signals:**
- Check: background jobs use Inngest (not in-process setTimeout)
- Check: webhook handlers are idempotent
- Check: event replay capability

**Status:**
- ✗ No event bus; background work done in route handlers
- ⚠ Some Inngest functions but critical flows still synchronous
- ✓ Inngest for all background work; webhooks routed through event bus

## Area: nextjs-antipatterns

### What to check
- `"use client"` on components that could be Server Components (no useState/useEffect/event handlers)
- `useEffect` for data fetching instead of Server Components or Route Handlers
- Client-side `fetch` in `useEffect` when server actions would work
- `useState` + `useEffect` for data that should live in server component props
- Nested `layout.tsx` files creating unnecessary layout nesting
- `next/dynamic` with `ssr: false` on components that don't need client-only rendering

### Status grades
- ✗ Next.js antipatterns detected: [count]
- ✓ Idiomatic Next.js App Router usage

## Area: ai-ui-patterns

### What to check
The "AI demo app" look for web:

- **SaaS template order**: Hero → Features grid → Pricing → CTA always in that exact order
- **shadcn/ui cargo-cult**: Components used with zero customization — default Zinc palette, default radii
- **Dark mode = inverted**: No separate dark palette, just `dark:` variants flipping light values
- **Tailwind soup**: `className` strings >100 characters — extract to component or `cn()` utility
- **Magic numbers**: `w-[237px]`, `mt-[13px]` — arbitrary values defeating the design system
- **Copy-paste responsive**: `md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` on every grid
- **Inter/Figtree everywhere**: System font with no typographic personality
- **Pastel gradient sameness**: Backgrounds using purple-to-blue or pink-to-orange gradients
- **Missing states**: No loading, error, or empty states — just the happy path
- **Div soup**: `<div role="button">` instead of `<button>`, `<div>` list items instead of `<li>`

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
- ARIA theater: `aria-label` on decorative divs, roles on wrong elements
- Missing alt text on `<img>` or generic alt="image"
- Tab order following DOM not logical flow
- Color-only status indicators
- Touch/click targets below 44x44px on interactive elements
- Missing `<label>` elements on form inputs (using placeholder as label)
- Heading level skips (h1 → h3)
- Missing skip-to-content link

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
