# Astro Research

This sub-command delegates to premium-core research with Astro/web-specific context.

Tell the user: run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) to perform competitor and market research.

---

When invoked from the Astro router, provide the following Astro-specific augmentation to the core research prompt before delegating:

## Context to Gather First

If not already known, collect:
1. **Site name** — what's the product called?
2. **Category** — content site, SaaS app, e-commerce, docs, blog, portfolio?
3. **Description** — one sentence: what does it do?
4. **Competitor URLs** — optional, for targeted design teardowns

Also detect from project:
- Output mode (`static`, `server`, `hybrid`) from `astro.config.mjs`
- Current integrations list from `package.json`
- Content Collections schema from `src/content/config.ts`
- Whether using islands (React components with `client:*` directives)

## Astro-Specific Research Augmentation

Add these dimensions to the core research queries:

| Query Type | Astro Augmentation |
|-----------|-------------------|
| Competitor scan | Add site category; request Lighthouse scores, tech stack detection (BuiltWith/Wappalyzer), content strategy |
| Design teardown | Add "content-first layout, islands architecture, zero-JS static pages"; ask about View Transitions usage |
| Architecture | Add "Astro islands, Content Collections, Astro Actions, tRPC, hybrid rendering, CDN caching" |
| Pricing | Add "SaaS web pricing, Stripe checkout, free tier vs trial, usage-based pricing" |
| Content strategy | Add "Content Collections, headless CMS, MDX, content-driven SEO, programmatic pages" |

## Post-Processing

After core research completes, extract and highlight:
- **Static vs dynamic split** — which competitors are mostly static vs server-rendered
- **Islands usage** — how competitors handle interactivity (full SPA vs partial hydration vs zero JS)
- **Content strategy** — CMS choice, content structure, SEO approach
- **Performance benchmarks** — Lighthouse scores, Core Web Vitals from competitors
- **Tech stack choices** — what frameworks and services competitors use
- **Design patterns** — content layout patterns, typography, whitespace usage

Present findings with Astro-specific recommendations:
- "3/5 competitors ship >200KB JS — Astro islands approach gives major performance advantage"
- "Market pricing clusters at $19/mo with 14-day free trial"
- "Top competitor uses View Transitions for seamless navigation — implement in create phase"
- "Category trend: long-form content pages are fully static, dashboards use islands"
