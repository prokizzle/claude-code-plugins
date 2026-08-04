# watchOS Research

Delegates to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with watchOS-specific prompts. Gathers competitive intelligence for the watch app category.

## Step 1: Load Context

Read `.agents/product-marketing-context.md` for:
- App name and category
- Target audience
- Competitive landscape (iOS competitors — now find their watch apps)
- Differentiation

If no context file exists:
> "Run `npx skills use coreyhaines31/marketingskills@product-marketing-context` first to establish app identity, then return here."

## Step 2: Delegate to Premium Core Research

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with the following watchOS-specific research prompts:

### 2.1 Competitor Watch Apps

Research prompt:
> "Find the top 5–10 watchOS apps in the {category} category. For each, document:
> - App name and developer
> - Watch app type: standalone, companion-required, or companion-optional
> - Primary watch interaction (what's the 1-tap action?)
> - Complication families offered
> - Watch-specific features not available on iOS
> - App Store rating and notable watch-specific reviews
> - Pricing: included with iOS, separate watch purchase, or subscription"

### 2.2 Complication Patterns

Research prompt:
> "For the top {category} watchOS apps, analyze their complications:
> - Which complication families do they support?
> - What data do they show in each family?
> - How often do timelines refresh?
> - Do they use dynamic or static complications?
> - Which watch faces are they most commonly pinned to?"

### 2.3 Watch-Specific UX Differentiators

Research prompt:
> "What watchOS UX patterns differentiate premium {category} apps from basic ones?
> - Haptic feedback strategy
> - Digital Crown usage
> - Always-on display implementation
> - Workout session integration (if fitness/health)
> - Smart notifications and actionable alerts
> - Voice input / dictation flows
> - Siri Shortcuts / App Intents on watch"

### 2.4 Pricing Models

Research prompt:
> "How do {category} apps price their watchOS experience?
> - Included free with iOS app purchase/subscription
> - Separate watch-only purchase tier
> - Watch features locked behind premium subscription
> - Standalone watch app pricing (no iOS required)
> - Average price points for watch-specific features"

## Step 3: Save Results

Save research output to `.premium/research/`:

```
.premium/research/
├── watch-competitors.md          # Competitor analysis
├── watch-complications.md        # Complication patterns
├── watch-ux-differentiators.md   # UX patterns and opportunities
└── watch-pricing.md              # Pricing benchmarks
```

## Step 4: Synthesize Opportunities

After research completes, present a summary:

```
watchOS Research Summary for {App Name}
═══════════════════════════════════════

Category: {category}
Competitors analyzed: {count}

Key Findings:
1. {Top insight about competitor watch apps}
2. {Complication opportunity — what competitors miss}
3. {UX differentiator — what could set this app apart}
4. {Pricing insight — where the market sits}

Recommended Watch Strategy:
- App type: {standalone / companion / hybrid}
- Complication families: {recommended families}
- Primary differentiator: {what to do differently}
- Pricing: {recommendation based on market}

Proceed to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (full mode) to implement? Or adjust strategy?
```

## Fallback

If research is unavailable (parallel-cli not installed/authenticated):

> "Research unavailable. Proceeding with generic watchOS best practices for {category} apps. Recommendations will not be personalized to your competitive landscape.
>
> To get personalized research later, install and authenticate parallel-cli (`parallel-cli login`, verify with `parallel-cli auth`) and run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (research mode) again."

Use `references/design-patterns.md` category patterns as fallback guidance.
