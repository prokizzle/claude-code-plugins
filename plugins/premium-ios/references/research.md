# iOS Research

Platform-specific research that wraps `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with iOS context and Axiom-powered Apple documentation research.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it **first**. Research depends on having clear:
- Target audience and personas (who to research competitors for)
- Competitive landscape (which competitors to analyze)
- Product differentiation (what makes this app different)
- Problems being solved (what pain points to validate in research)

The context file bootstraps all research queries with the right framing.

## Step 1: Gather iOS Context

If not already known, ask:
1. **App name** — what's the product called?
2. **Category** — App Store category (Health & Fitness, Productivity, Lifestyle, etc.)
3. **Description** — one sentence: what does it do?
4. **Competitor URLs or names** — from product-marketing-context competitive landscape

Also detect from project:
- Deployment target (minimum iOS version)
- Whether using SwiftUI or UIKit
- Current dependency list (from `Tuist/Package.swift` or `Package.swift`)

## Step 2: Apple Platform Research

Invoke Axiom skills to gather authoritative Apple platform knowledge:

### 2.1 HIG Research

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-hig` for category-appropriate design guidance:
- Which HIG patterns apply to this app category?
- Recommended navigation paradigm (tabs, sidebar, modal)
- Color and typography conventions for this category
- Platform expectations (widgets, Live Activities, complications)

### 2.2 API Capabilities Research

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-apple-docs` for framework capabilities relevant to the app:
- Which Apple frameworks should this app use? (HealthKit, MapKit, AVFoundation, etc.)
- What iOS version features should be adopted? (Swift Concurrency, SwiftData, etc.)
- Are there new WWDC features that apply?

Use `npx skills use CharlesWiltgen/Axiom@axiom-apple-docs-research` for deeper investigation:
- WWDC session transcripts for relevant technologies
- Sample code from Apple developer documentation
- Best practices from platform engineering guides

### 2.3 Modern iOS Features

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` to check for latest platform features:
- Liquid Glass design system applicability
- New SwiftUI APIs available at deployment target
- Foundation Models (on-device AI) opportunities

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-app-intents-ref` for system integration:
- App Intents for Siri and Shortcuts
- Spotlight indexing opportunities
- Control Center widgets

### 2.4 StoreKit Research

If app will have monetization, invoke `npx skills use CharlesWiltgen/Axiom@axiom-storekit-ref`:
- Subscription vs consumable vs non-consumable decision
- StoreKit Views availability at deployment target
- Family Sharing and offer code capabilities
- Win-back offer patterns

## Step 3: Augment Research Queries

Add iOS-specific context to research prompts before delegating to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode):

| Query Type | iOS Augmentation |
|-----------|-----------------|
| Competitor scan | Add "iOS App Store" + category; request App Store ratings, download estimates |
| Design teardown | Add "SwiftUI native patterns"; ask about SF Symbols usage, Dynamic Island, widgets |
| Architecture | Add "SwiftUI MVI pattern, Factory DI, Swift concurrency" |
| Pricing | Add "App Store subscription pricing, introductory offers, family sharing" |
| Onboarding | Add "iOS permissions (notifications, tracking, health), Sign in with Apple" |

## Step 4: Delegate to Core

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (research mode) with the augmented context. All provider routing, schema selection, and result persistence is handled by core.

## Step 5: iOS-Specific Post-Processing

After core research completes, extract and highlight:
- **SwiftUI vs UIKit split** — which competitors use each
- **App Store pricing tiers** — subscription vs one-time, intro offers
- **iOS-specific design patterns** — use of widgets, Live Activities, Dynamic Island
- **Dependency choices** — what frameworks competitors likely use
- **App Store Optimization signals** — keywords, screenshot patterns, rating strategies

### 5.1 Axiom-Enhanced Analysis

Cross-reference research findings with Axiom knowledge:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility`:
- "Competitors lack VoiceOver support — opportunity to differentiate"
- Accessibility compliance level of top competitors

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance`:
- Performance benchmarks for the app category
- Expected launch time, memory budget, battery impact

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-extensions-widgets`:
- Widget opportunities competitors are using or missing
- Live Activity patterns in this category

Present findings with iOS-specific recommendations:
- "4/5 competitors use custom design systems, not default SwiftUI styles"
- "Market pricing clusters at $9.99/mo with 7-day free trial"
- "Top competitor uses widgets for engagement — consider for create phase"
- "None of the top 5 competitors support VoiceOver — accessibility is a differentiator"
- "Category standard is NavigationSplitView on iPad — plan for it"

## Step 6: CRO Research

Using product-marketing-context, run targeted CRO research:

### Pricing Research

Invoke `npx skills use coreyhaines31/marketingskills@pricing-strategy` in research mode:
- Map competitor pricing tiers, trial lengths, intro offers
- Identify value metric (per-user, per-usage, flat fee) for this category
- Benchmark against product-marketing-context competitive landscape

### Onboarding Research

Invoke `npx skills use coreyhaines31/marketingskills@onboarding-cro` in research mode:
- How do top competitors structure their first-run experience?
- What permissions do they request and when?
- Time-to-value benchmarks for this category

### Paywall Research

Invoke `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` in research mode:
- Where in the user journey do competitors trigger paywalls?
- What paywall patterns are used (hard gate, soft gate, metered)?
- What social proof and objection handling patterns appear?

### Launch Research (if pre-launch)

Invoke `npx skills use coreyhaines31/marketingskills@launch-strategy`:
- App Store launch patterns for this category
- ASO keyword research (via `npx skills use coreyhaines31/marketingskills@app-store-optimization`)
- Pre-launch audience building channels

## Step 7: Save Research Artifacts

Save to `.premium/research/`:
- `market-analysis.json` — competitor data, pricing, ratings
- `design-inspiration.json` — design patterns, color palettes, typography
- `platform-capabilities.json` — Axiom-sourced Apple platform recommendations
- `opportunities.json` — gaps in competitor offerings, accessibility differentiators
- `cro-benchmarks.json` — pricing tiers, onboarding patterns, paywall triggers from competitors
