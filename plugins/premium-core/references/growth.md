# Growth, Conversion & Distribution Sequence

Orchestrates the full `marketing-skills` surface with detection (skip what's done), relevance gating, and research integration (personalize with market data). Do not limit growth work to the legacy CRO subset when SEO, content, paid acquisition, sales enablement, or RevOps are clearly relevant.

## Step 1: Detection — What's Already Done?

Scan the project for evidence of completed growth steps:

| Category | Skills | Done Signal |
|------|-------|-------------|
| Product foundation | `product-marketing-context`, `marketing-psychology` | Positioning doc exists, audience/voice documented, objections and differentiation captured |
| Copy & messaging | `copywriting`, `copy-editing`, `humanizer` | Core landing/pricing/email copy exists and reads product-specific rather than generic AI output |
| Conversion core | `page-cro`, `form-cro`, `signup-flow-cro`, `onboarding-cro`, `paywall-upgrade-cro`, `popup-cro`, `pricing-strategy` | Marketing pages, forms, signup, onboarding, monetization surfaces, and prompts are intentionally optimized |
| Measurement | `analytics-tracking`, `ab-test-setup` | Tracking plan exists, key conversion events fire correctly, experiments are defined or running |
| Retention & loops | `churn-prevention`, `referral-program` | Save flows, dunning, referral incentives, and sharing triggers exist |
| SEO & discovery | `content-strategy`, `seo-audit`, `ai-seo`, `site-architecture`, `schema-markup`, `programmatic-seo`, `competitor-alternatives` | SEO plan exists, structured data present, internal linking is intentional, and discovery pages exist where relevant |
| Distribution & demand gen | `email-sequence`, `lead-magnets`, `paid-ads`, `ad-creative`, `social-content`, `cold-email`, `free-tool-strategy`, `marketing-ideas` | Email automation, acquisition channels, social/ads assets, and lead capture loops are defined |
| Sales & RevOps | `sales-enablement`, `revops` | Sales collateral, lead stages, handoff rules, and reporting are documented |
| Launch | `launch-strategy` | Launch plan doc, phased rollout, beta program, and channel plan exist |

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

1. **Foundation** — `product-marketing-context`, `marketing-psychology`
2. **Copy** — `copywriting`, `copy-editing`, `humanizer`
3. **Conversion core** — `page-cro`, `form-cro`, `signup-flow-cro`, `onboarding-cro`, `paywall-upgrade-cro`, `popup-cro`, `pricing-strategy`
4. **Measurement** — `analytics-tracking`, `ab-test-setup`
5. **Retention & loops** — `churn-prevention`, `referral-program`
6. **SEO & discovery** — `content-strategy`, `seo-audit`, `ai-seo`, `site-architecture`, `schema-markup`, `programmatic-seo`, `competitor-alternatives`
7. **Distribution & demand gen** — `email-sequence`, `lead-magnets`, `paid-ads`, `ad-creative`, `social-content`, `cold-email`, `free-tool-strategy`, `marketing-ideas`
8. **Sales & RevOps** — `sales-enablement`, `revops`
9. **Launch** — `launch-strategy`

**Platform-specific adjustments:**
- **iOS:** Sign in with Apple required, TestFlight beta, App Store phased release
- **Android:** Google Sign-In, Play Store beta tracks, staged rollout %
- **Web (Next.js/Astro):** Homepage + pricing `page-cro`, schema/SEO audits, content strategy, email-first signup, Vercel preview deployments, soft launch

## Step 5: Humanize

After all CRO skills have run, invoke `premium-core humanize` to audit and fix all generated copy.

## Step 6: Summary

Present what was completed:
- Which skills ran and key decisions made
- Any items still needing user input (pricing numbers, launch dates)
- Recommend: run `/premium-core audit` to verify quality
