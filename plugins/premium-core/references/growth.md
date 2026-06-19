# Growth, Conversion & Distribution Sequence

Orchestrates the full `marketing-skills` surface with detection (skip what's done), relevance gating, and research integration (personalize with market data). Do not limit growth work to the legacy CRO subset when SEO, content, paid acquisition, sales enablement, or RevOps are clearly relevant.

## Step 1: Detection — What's Already Done?

Scan the project for evidence of completed growth steps:

| Category | Skills | Done Signal |
|------|-------|-------------|
| Product foundation | `npx skills use coreyhaines31/marketingskills@product-marketing-context`, `npx skills use coreyhaines31/marketingskills@marketing-psychology` | Positioning doc exists, audience/voice documented, objections and differentiation captured |
| Copy & messaging | `npx skills use coreyhaines31/marketingskills@copywriting`, `npx skills use coreyhaines31/marketingskills@copy-editing`, `npx skills use blader/humanizer@humanizer` | Core landing/pricing/email copy exists and reads product-specific rather than generic AI output |
| Conversion core | `npx skills use coreyhaines31/marketingskills@page-cro`, `npx skills use coreyhaines31/marketingskills@form-cro`, `npx skills use coreyhaines31/marketingskills@signup-flow-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@popup-cro`, `npx skills use coreyhaines31/marketingskills@pricing-strategy` | Marketing pages, forms, signup, onboarding, monetization surfaces, and prompts are intentionally optimized |
| Measurement | `npx skills use coreyhaines31/marketingskills@analytics-tracking`, `npx skills use coreyhaines31/marketingskills@ab-test-setup` | Tracking plan exists, key conversion events fire correctly, experiments are defined or running |
| Retention & loops | `npx skills use coreyhaines31/marketingskills@churn-prevention`, `npx skills use coreyhaines31/marketingskills@referral-program` | Save flows, dunning, referral incentives, and sharing triggers exist |
| SEO & discovery | `npx skills use coreyhaines31/marketingskills@content-strategy`, `npx skills use coreyhaines31/marketingskills@seo-audit`, `npx skills use coreyhaines31/marketingskills@ai-seo`, `npx skills use coreyhaines31/marketingskills@site-architecture`, `npx skills use coreyhaines31/marketingskills@schema-markup`, `npx skills use coreyhaines31/marketingskills@programmatic-seo`, `npx skills use coreyhaines31/marketingskills@competitor-alternatives` | SEO plan exists, structured data present, internal linking is intentional, and discovery pages exist where relevant |
| Distribution & demand gen | `npx skills use coreyhaines31/marketingskills@email-sequence`, `npx skills use coreyhaines31/marketingskills@lead-magnets`, `npx skills use coreyhaines31/marketingskills@paid-ads`, `npx skills use coreyhaines31/marketingskills@ad-creative`, `npx skills use coreyhaines31/marketingskills@social-content`, `npx skills use coreyhaines31/marketingskills@cold-email`, `npx skills use coreyhaines31/marketingskills@free-tool-strategy`, `npx skills use coreyhaines31/marketingskills@marketing-ideas` | Email automation, acquisition channels, social/ads assets, and lead capture loops are defined |
| Sales & RevOps | `npx skills use coreyhaines31/marketingskills@sales-enablement`, `npx skills use coreyhaines31/marketingskills@revops` | Sales collateral, lead stages, handoff rules, and reporting are documented |
| Launch | `npx skills use coreyhaines31/marketingskills@launch-strategy` | Launch plan doc, phased rollout, beta program, and channel plan exist |

Classify each as:
- ✓ **Done** — evidence found, skip unless user wants to re-run
- ⚠ **Partial** — some elements present but incomplete
- ✗ **Missing** — no evidence found

## Step 2: Present Status

```
Growth Status:

Foundation:         ✓ product-marketing-context found
Copy:               ⚠ Homepage copy exists but still needs copy-editing + humanizer
Conversion core:    ✗ No page-cro / signup / onboarding optimization detected
Measurement:        ✗ No trustworthy analytics plan or active tests
Retention:          ✗ No churn-save or referral loop detected
SEO & discovery:    ⚠ Basic metadata present, but no seo-audit / schema / content plan
Distribution:       ✗ No email sequence, lead magnet, social, or ads plan
Sales & RevOps:     ✗ No sales collateral or lifecycle definitions
Launch strategy:    ✗ No launch plan

Run all relevant missing areas? Or pick specific categories.
```

## Step 3: Research Integration

If `.premium/research/competitors.json` exists, inject competitor data into each skill's context:

| Skill group | Research Data Used |
|-------|-------------------|
| Foundation + copy | Competitor names, weaknesses, market gaps, voice patterns, proof points |
| Conversion core | Competitor onboarding, page structure, pricing/paywall patterns, form friction, CTA language |
| Measurement | Funnel definitions, benchmark conversion rates, attribution gaps |
| Retention + loops | Industry churn rates, referral incentives, save-offer tactics |
| SEO + discovery | Keyword landscape, site structure patterns, content gaps, comparison-page opportunities |
| Distribution + demand gen | Channel benchmarks, audience signals, lead-magnet formats, ad/messaging angles |
| Sales + RevOps | ICP definitions, objection patterns, lifecycle handoffs, pipeline friction |
| Launch | Market timing, launch sequencing, competitor launch patterns |

When invoking each skill, prepend: "Context from market research: {relevant findings}"

## Step 4: Execute Sequence

Invoke relevant marketing-skills in order, skipping ✓ done items and omitting categories that do not fit the product:

1. **Foundation** — `npx skills use coreyhaines31/marketingskills@product-marketing-context`, `npx skills use coreyhaines31/marketingskills@marketing-psychology`
2. **Copy** — `npx skills use coreyhaines31/marketingskills@copywriting`, `npx skills use coreyhaines31/marketingskills@copy-editing`, `npx skills use blader/humanizer@humanizer`
3. **Conversion core** — `npx skills use coreyhaines31/marketingskills@page-cro`, `npx skills use coreyhaines31/marketingskills@form-cro`, `npx skills use coreyhaines31/marketingskills@signup-flow-cro`, `npx skills use coreyhaines31/marketingskills@onboarding-cro`, `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro`, `npx skills use coreyhaines31/marketingskills@popup-cro`, `npx skills use coreyhaines31/marketingskills@pricing-strategy`
4. **Measurement** — `npx skills use coreyhaines31/marketingskills@analytics-tracking`, `npx skills use coreyhaines31/marketingskills@ab-test-setup`
5. **Retention & loops** — `npx skills use coreyhaines31/marketingskills@churn-prevention`, `npx skills use coreyhaines31/marketingskills@referral-program`
6. **SEO & discovery** — `npx skills use coreyhaines31/marketingskills@content-strategy`, `npx skills use coreyhaines31/marketingskills@seo-audit`, `npx skills use coreyhaines31/marketingskills@ai-seo`, `npx skills use coreyhaines31/marketingskills@site-architecture`, `npx skills use coreyhaines31/marketingskills@schema-markup`, `npx skills use coreyhaines31/marketingskills@programmatic-seo`, `npx skills use coreyhaines31/marketingskills@competitor-alternatives`
7. **Distribution & demand gen** — `npx skills use coreyhaines31/marketingskills@email-sequence`, `npx skills use coreyhaines31/marketingskills@lead-magnets`, `npx skills use coreyhaines31/marketingskills@paid-ads`, `npx skills use coreyhaines31/marketingskills@ad-creative`, `npx skills use coreyhaines31/marketingskills@social-content`, `npx skills use coreyhaines31/marketingskills@cold-email`, `npx skills use coreyhaines31/marketingskills@free-tool-strategy`, `npx skills use coreyhaines31/marketingskills@marketing-ideas`
8. **Sales & RevOps** — `npx skills use coreyhaines31/marketingskills@sales-enablement`, `npx skills use coreyhaines31/marketingskills@revops`
9. **Launch** — `npx skills use coreyhaines31/marketingskills@launch-strategy`

**Platform-specific adjustments:**
- **iOS:** Sign in with Apple required, TestFlight beta, App Store phased release
- **Android:** Google Sign-In, Play Store beta tracks, staged rollout %
- **Web (Next.js/Astro):** Homepage + pricing `npx skills use coreyhaines31/marketingskills@page-cro`, schema/SEO audits, content strategy, email-first signup, Vercel preview deployments, soft launch

## Step 5: Humanize

After all CRO skills have run, invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) to audit and fix all generated copy.

## Step 6: Summary

Present what was completed:
- Which skills ran and key decisions made
- Any items still needing user input (pricing numbers, launch dates)
- Recommend: run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (audit mode) to verify quality
