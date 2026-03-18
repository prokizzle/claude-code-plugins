---
name: premium-android-research
description: Use when researching Android app competitors, design patterns, or Compose architecture. Wraps premium-core research with Android context — Play Store data, Compose patterns, Material 3 trends. Triggers on 'research Android apps', 'Android competitor analysis', 'Android design inspiration', 'Compose best practices'
---

# Android Research

Platform-specific research that wraps `premium-research` with Android context.

## Step 1: Gather Android Context

If not already known, ask:
1. **App name** — what's the product called?
2. **Category** — Play Store category (Health & Fitness, Productivity, Lifestyle, etc.)
3. **Description** — one sentence: what does it do?
4. **Competitor URLs or names** — optional, for targeted design teardowns

Also detect from project:
- `minSdk` and `targetSdk` from `build.gradle.kts`
- Whether using Compose or legacy Views
- Current dependency list (from `gradle/libs.versions.toml` or `build.gradle.kts`)

## Step 2: Augment Research Queries

Add Android-specific context to research prompts before delegating to `premium-research`:

| Query Type | Android Augmentation |
|-----------|---------------------|
| Competitor scan | Add "Google Play Store" + category; request Play Store ratings, download counts, review sentiment |
| Design teardown | Add "Jetpack Compose native patterns"; ask about Material 3 adoption, dynamic color, widgets |
| Architecture | Add "Orbit MVI pattern, Hilt DI, Kotlin coroutines, Compose state management" |
| Pricing | Add "Google Play subscription pricing, introductory offers, regional pricing, grace periods" |
| Onboarding | Add "Android permissions (notifications, location, health connect), Google Sign-In" |

## Step 3: Delegate to Core

Invoke `premium-research` with the augmented context. All provider routing, schema selection, and result persistence is handled by core.

## Step 4: Android-Specific Post-Processing

After core research completes, extract and highlight:
- **Compose vs Views split** — which competitors use each
- **Play Store pricing tiers** — subscription vs one-time, intro offers, regional pricing
- **Android-specific design patterns** — use of widgets, dynamic color, foldable support
- **Dependency choices** — what frameworks competitors likely use (Hilt vs Koin, Orbit vs MVI libraries)
- **Play Store Optimization signals** — keywords, screenshot patterns, rating strategies

Present findings with Android-specific recommendations:
- "4/5 competitors use custom Material 3 themes, not default purple"
- "Market pricing clusters at $7.99/mo with 7-day free trial"
- "Top competitor uses app widgets for engagement — consider for create phase"
