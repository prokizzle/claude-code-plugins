# Next.js Detection Rules

Detection signals for each area. Used by all verb skills to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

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
- Run AI-ism scan (see `/premium-core humanize` detection patterns)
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
