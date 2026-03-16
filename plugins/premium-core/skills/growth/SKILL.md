---
name: growth
description: Use when optimizing an app for growth and conversion. Orchestrates marketing-skills in sequence — product positioning, onboarding CRO, signup flow, paywall, pricing, churn prevention, referral, A/B testing, launch strategy. Triggers on 'optimize conversion', 'growth strategy', 'CRO', 'paywall optimization', 'launch plan'
---

# Growth & Conversion Sequence

Orchestrates the marketing-skills CRO sequence with detection (skip what's done) and research integration (personalize with market data).

## Step 1: Detection — What's Already Done?

Scan the project for evidence of completed CRO steps:

| Step | Skill | Done Signal |
|------|-------|-------------|
| Product positioning | `product-marketing-context` | `.agents/product-marketing-context.md` exists or similar positioning doc |
| Onboarding optimization | `onboarding-cro` | Onboarding flow with permission timing, progress indicators, value-first screens |
| Signup flow | `signup-flow-cro` | Social auth (Sign in with Apple / Google), optimized form fields |
| Paywall design | `paywall-upgrade-cro` | Paywall view with feature gates, tier comparison, social proof |
| Pricing strategy | `pricing-strategy` | Multiple subscription tiers configured, price anchoring present |
| Churn prevention | `churn-prevention` | Cancel flow with save offers, exit survey, dunning for failed payments |
| Referral program | `referral-program` | Referral mechanism, incentive structure, share triggers |
| A/B testing | `ab-test-setup` | Test configuration, variant definitions, sample size planning |
| Launch strategy | `launch-strategy` | Launch plan doc, phased rollout, beta program |

Classify each as:
- ✓ **Done** — evidence found, skip unless user wants to re-run
- ⚠ **Partial** — some elements present but incomplete
- ✗ **Missing** — no evidence found

## Step 2: Present Status

```
Growth & Conversion Status:

Product positioning:  ✓ .agents/product-marketing-context.md found
Onboarding:          ✗ No optimized onboarding flow detected
Signup flow:         ⚠ Social auth present but form not optimized
Paywall:             ✗ No paywall view found
Pricing:             ✗ No subscription tiers configured
Churn prevention:    ✗ No cancel flow or exit survey
Referral:            ✗ No referral mechanism
A/B testing:         ✗ No test configuration
Launch strategy:     ✗ No launch plan

Run all missing? Or pick specific areas.
```

## Step 3: Research Integration

If `.premium/research/competitors.json` exists, inject competitor data into each skill's context:

| Skill | Research Data Used |
|-------|-------------------|
| `product-marketing-context` | Competitor names, weaknesses, market gaps |
| `onboarding-cro` | Competitor onboarding patterns, time-to-value benchmarks |
| `paywall-upgrade-cro` | Competitor paywall designs, conversion patterns |
| `pricing-strategy` | Competitor price points, freemium vs trial split |
| `churn-prevention` | Industry churn rates, competitor retention tactics |
| `referral-program` | Competitor referral incentives |
| `launch-strategy` | Market timing, competitor launch patterns |

When invoking each skill, prepend: "Context from market research: {relevant findings}"

## Step 4: Execute Sequence

Invoke marketing-skills in order, skipping ✓ done items:

1. `product-marketing-context` — foundational, everything else references this
2. `onboarding-cro` — first-run experience
3. `signup-flow-cro` — registration optimization
4. `paywall-upgrade-cro` — upgrade experience
5. `pricing-strategy` — subscription tier validation
6. `churn-prevention` — retention flows
7. `referral-program` — viral loops
8. `ab-test-setup` — experiment planning
9. `launch-strategy` — rollout plan

**Platform-specific adjustments:**
- **iOS:** Sign in with Apple required, TestFlight beta, App Store phased release
- **Android:** Google Sign-In, Play Store beta tracks, staged rollout %
- **Web (Next.js/Astro):** Email-first signup, Vercel preview deployments, soft launch

## Step 5: Humanize

After all CRO skills have run, invoke `premium-core:humanize` to audit and fix all generated copy.

## Step 6: Summary

Present what was completed:
- Which skills ran and key decisions made
- Any items still needing user input (pricing numbers, launch dates)
- Recommend: run `/premium-core:audit` to verify quality
