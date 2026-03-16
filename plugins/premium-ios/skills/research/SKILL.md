---
name: research
description: Use when researching iOS app competitors, design patterns, or SwiftUI architecture. Wraps premium-core research with iOS context — App Store data, SwiftUI patterns, iOS design trends. Triggers on 'research iOS apps', 'iOS competitor analysis', 'iOS design inspiration', 'SwiftUI best practices'
---

# iOS Research

Platform-specific research that wraps `premium-core:research` with iOS context.

## Step 1: Gather iOS Context

If not already known, ask:
1. **App name** — what's the product called?
2. **Category** — App Store category (Health & Fitness, Productivity, Lifestyle, etc.)
3. **Description** — one sentence: what does it do?
4. **Competitor URLs or names** — optional, for targeted design teardowns

Also detect from project:
- Deployment target (minimum iOS version)
- Whether using SwiftUI or UIKit
- Current dependency list (from `Tuist/Package.swift` or `Package.swift`)

## Step 2: Augment Research Queries

Add iOS-specific context to research prompts before delegating to `premium-core:research`:

| Query Type | iOS Augmentation |
|-----------|-----------------|
| Competitor scan | Add "iOS App Store" + category; request App Store ratings, download estimates |
| Design teardown | Add "SwiftUI native patterns"; ask about SF Symbols usage, Dynamic Island, widgets |
| Architecture | Add "SwiftUI MVI pattern, Factory DI, Swift concurrency" |
| Pricing | Add "App Store subscription pricing, introductory offers, family sharing" |
| Onboarding | Add "iOS permissions (notifications, tracking, health), Sign in with Apple" |

## Step 3: Delegate to Core

Invoke `premium-core:research` with the augmented context. All provider routing, schema selection, and result persistence is handled by core.

## Step 4: iOS-Specific Post-Processing

After core research completes, extract and highlight:
- **SwiftUI vs UIKit split** — which competitors use each
- **App Store pricing tiers** — subscription vs one-time, intro offers
- **iOS-specific design patterns** — use of widgets, Live Activities, Dynamic Island
- **Dependency choices** — what frameworks competitors likely use
- **App Store Optimization signals** — keywords, screenshot patterns, rating strategies

Present findings with iOS-specific recommendations:
- "4/5 competitors use custom design systems, not default SwiftUI styles"
- "Market pricing clusters at $9.99/mo with 7-day free trial"
- "Top competitor uses widgets for engagement — consider for create phase"
