# Premium Web Stack Selection Matrix

Use this before recommending any premium-web stack. The goal is not to list tools — it is to choose the smallest coherent stack that cleanly fits the product.

## Step 0: Tool-first operating posture

Before any provider-specific setup or mutation, read `references/shared/tool-first-auth-gates.md`.

Rules:
- prefer MCP/CLI over dashboard click-throughs
- authenticate before mutation
- discover org/project/profile/team context before choosing one
- use `/find-skills` if the right provider support is missing

## Step 1: Classify the product

Decide:
- Product shape: marketing site, SaaS app, internal tool, realtime collaboration, AI workflow app, content product, commerce
- Surface mix: public content, authenticated app, admin/backoffice, integrations
- Primary constraints: SEO, realtime, offline, compliance, existing cloud, budget, team familiarity

## Step 2: Choose the framework

| Option | Choose when | Avoid when |
|---|---|---|
| Next.js | You want App Router/RSC, mixed public+app surfaces, Vercel-first full-stack ergonomics | The app is mostly a client app with complex route-state UX and little need for RSC |
| React Router v7 | The product is app-heavy, dashboard-heavy, or workflow-heavy; loader/action flows and Vite speed are a good fit | The product is mostly static/content SEO or wants Next.js-specific platform features |
| Astro | The product is content-led, SEO-led, or marketing-heavy with minimal JS | The product is primarily an authenticated app surface |
| Hybrid | Use Astro for marketing/public content and Next.js or React Router for the app | Don't split if team capacity is too small or the product can stay coherent in one framework |

## Step 3: Decide how much TanStack to use

| TanStack level | Choose when |
|---|---|
| Query only | Default for server state in app-heavy React Router or client-heavy Next.js surfaces |
| Query + Table/Form/Virtual | The app has dense tables, filters, faceting, complex forms, or heavy URL-state coordination |
| TanStack-first stack | Only when the team explicitly wants a TanStack-centered app platform and can absorb the extra surface area |

Rule: TanStack Start is opt-in, not default. Prefer React Router v7 + selected TanStack libraries unless the team clearly wants a TanStack-first framework posture.

## Step 4: Choose one primary backend owner

Pick exactly one primary owner for auth/data/storage unless there is a clear boundary.

Default posture for this plugin:
- Vercel is the default frontend/hosting layer
- Firebase is the default simple secondary backend when you need a managed app backend quickly
- AWS is the secondary backend choice when constraints, integrations, or operations justify the extra complexity
- Do not contort the architecture to stay purely inside Vercel if Firebase, Supabase, or AWS makes the product simpler or more efficient

| Backend owner | Choose when | Typical fit |
|---|---|---|
| Firebase | You want the simplest managed app backend after Vercel; realtime/offline/mobile alignment matters more than relational modeling | Consumer apps, collaboration, shared mobile/web backend |
| Supabase | You want Postgres, auth, storage, realtime, and fast delivery in one stack | B2B SaaS, CRUD-heavy apps, dashboards, internal tools |
| AWS | Existing AWS gravity, compliance, queues, event-driven systems, or private networking justify extra complexity | Enterprise SaaS, async/integration-heavy backends |
| Custom Postgres + services | Team wants low lock-in and owns more of the backend surface | Mature teams with explicit architecture preferences |

## Step 5: Choose auth owner

- Use backend-native auth first when Supabase or Firebase is already the backend owner.
- Use Clerk/Auth0 only when you need stronger auth UX, B2B admin features, or external identity without making auth/data ownership muddy.
- Don't recommend both backend-native auth and external auth as co-equal defaults.

## Step 6: Choose state ownership

- Server state: TanStack Query by default for app-heavy React products
- URL/route state: router search params or route modules
- Local component state: React local state
- Shared client workflow/UI state: Zustand only when state truly spans routes/components

Anti-pattern: using Zustand for server truth, auth truth, or long-lived cache that should belong to the backend/query layer.

## Step 7: Choose hosting

- Default frontend hosting: Vercel
- Prefer the most efficient overall system, not the most Vercel-native system
- Keep Vercel frontend even when backend is AWS unless policy/network constraints force AWS hosting
- Prefer Vercel + Firebase over Vercel + AWS when both solve the problem and Firebase is materially simpler
- Use split frontend/backend hosting when that keeps ops simpler

## Step 8: Choose observability baseline

| Situation | Baseline |
|---|---|
| Standard product app | Sentry + PostHog + hosting analytics |
| AWS-heavy operations | Sentry + OpenTelemetry + CloudWatch/X-Ray |
| Very small MVP | Sentry minimum, then add product analytics when signal is needed |

Observability is mandatory for premium posture.

## Step 9: Choose pragmatic integrations

Prefer integrations with clear value and clean boundaries:
- Email: Resend or Postmark
- Rate limiting / queues / cache: Upstash where it keeps ops simple
- Postgres hosting: Neon when you want managed Postgres without full Supabase scope
- Feature flags / product analytics: PostHog for most teams
- Vercel marketplace services: only recommend if they clearly reduce setup cost without obscuring ownership

Rule: use a Vercel marketplace add-on only when it is the simplest efficient choice, not because the stack should remain Vercel-only.

## Anti-patterns to avoid

- Supabase + Firebase + AWS all acting like primary backends
- Zustand replacing backend/query state
- TanStack-everything by default when Query alone would do
- AWS frontend hosting by default just because the backend is on AWS
- Adding tools because they are trendy rather than because they remove real product risk

## Output format

When recommending a stack, always report:
- chosen framework
- chosen backend owner
- chosen auth owner
- chosen server/client state model
- chosen hosting model
- chosen observability baseline
- 1–2 rejected alternatives with why they lost