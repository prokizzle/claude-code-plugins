# Next.js Research

Platform-specific research that wraps `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with Next.js/web context.

## Step 1: Gather Web Context

If not already known, ask:
1. **Product name** — what's the product called?
2. **Category** — SaaS, marketplace, content platform, e-commerce, developer tool, etc.
3. **Description** — one sentence: what does it do?
4. **Competitor URLs** — optional, for targeted design teardowns

Also detect from project:
- Next.js version (from `package.json`)
- Whether using App Router or Pages Router
- Current dependency list (from root and workspace `package.json` files)
- Turborepo structure (if present)

## Step 2: Version Verification

> **Prerequisite:** parallel-cli must be installed and authenticated.
> Install: `npm i -g parallel-cli` (or `pipx install parallel-cli`). Auth: run `parallel-cli login`
> (device OAuth) or set `PARALLEL_API_KEY`. Verify with `parallel-cli auth`.

Use parallel-cli (`parallel-cli extract <url>` for a page, `parallel-cli search "<query>"` for facts) + context7 to verify latest stable versions:
- Next.js (check `nextjs.org/blog` for latest release)
- React (stable vs canary)
- Tailwind CSS v4 (check `tailwindcss.com`)
- DaisyUI 5 (check `daisyui.com`)
- Tailwind UI (check `tailwindui.com`)
- tRPC, Drizzle ORM, Inngest
- Clerk, Stripe SDK versions

Generate a **version manifest** pinning all dependencies with verified versions. Save to `.premium/research/version-manifest.json`.

## Step 3: Augment Research Queries

Add Next.js-specific context to research prompts before delegating to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode):

| Query Type | Web Augmentation |
|-----------|-----------------|
| Competitor scan | Add "SaaS web app" + category; request traffic estimates, tech stack (via BuiltWith/Wappalyzer patterns) |
| Design teardown | Add "Tailwind + DaisyUI 5 + Tailwind UI patterns"; ask about dark mode, responsive design, motion design |
| Architecture | Add "Next.js App Router, Server Components, tRPC, Turborepo monorepo, Vercel-primary frontend, one primary backend owner" |
| Pricing | Add "SaaS subscription pricing, free tier, usage-based, seat-based, annual discounts" |
| Onboarding | Add "web onboarding flows, progressive disclosure, product tours, activation metrics" |

## Step 4: Delegate to Core

Invoke run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with the augmented context. All provider routing, schema selection, and result persistence is handled by core.

## Step 5: Web-Specific Post-Processing

After core research completes, extract and highlight:
- **Tech stack analysis** — what frameworks/libraries competitors use
- **Pricing model breakdown** — free tier vs paid, seat-based vs usage, trial length
- **Design patterns** — dashboard layouts, onboarding flows, settings pages
- **Performance benchmarks** — Core Web Vitals of competitor sites (via PageSpeed Insights)
- **SEO strategy** — content marketing, programmatic SEO, meta tag patterns

Present findings with Next.js-specific recommendations:
- "3/5 competitors use Tailwind + custom design system, not default DaisyUI 5 styles"
- "Market pricing clusters at $29/mo for teams with 14-day free trial"
- "Top competitor scores 95+ on Lighthouse — consider for audit phase"
- "All competitors use Server Components for data-heavy pages"
