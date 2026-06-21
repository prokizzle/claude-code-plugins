# Research Prompt Templates

Prompt templates organized by verb and area. Each template includes placeholder variables, recommended schema, and the parallel-cli command to run it with.

## Discovery Prompts

### Broad Market Scan
```
Research the top {N} apps in the {CATEGORY} category. For each: name, description,
key features, pricing model, design quality, and user complaints. Focus on apps
competing with {APP_NAME} which {APP_DESCRIPTION}.
```
- Schema: `competitor-analysis.json`
- Command: `parallel-cli research run "<q>" -o <name>`
- Feeds: `full` step 1, `growth` positioning

### Competitor Identification
```
Find direct and indirect competitors to {APP_NAME}, a {CATEGORY} app that
{APP_DESCRIPTION}. Include: established players, rising alternatives, and
adjacent products users might choose instead.
```
- Schema: `competitor-analysis.json`
- Command: `parallel-cli findall "<entities>"` or `parallel-cli search "<q>"`

## Design System Prompts

### Site Design Teardown
```
Analyze the visual design of {URL}. Extract: color palette (hex values),
typography choices (fonts, sizes, weights), spacing patterns, component
patterns, animation style, and what makes their UI feel premium. Focus on
elements relevant to {CATEGORY} apps.
```
- Schema: `design-system-research.json`
- Command: `parallel-cli research run "<teardown prompt + fields>" -o <name>` (or `parallel-cli extract <url>` for the raw page)

### Category Design Trends
```
What are the current design trends for {CATEGORY} apps in {YEAR}? Focus on:
color palettes, typography, iconography style, animation patterns, and
premium indicators. Compare {PLATFORM} (iOS/Android/web) specific trends.
```
- Schema: `design-system-research.json`
- Command: `parallel-cli research run "<q>" -o <name>`

## Architecture Prompts

### Framework Best Practices
```
Find current best practices for {FRAMEWORK} apps that handle {USE_CASE}.
Focus on: architecture patterns, common tech debt in AI-generated code,
scaling considerations, and recommended cloud services. Target audience
is {AUDIENCE} and the app is {APP_DESCRIPTION}.
```
- Schema: `refactoring-research.json`
- Command: `parallel-cli research run "<q>" -o <name>`

### Scaling Patterns
```
What breaks at scale for {FRAMEWORK} {APP_TYPE} apps? Find: database
bottlenecks, API rate limits, caching strategies, background job patterns,
and cost thresholds. Focus on the path from 1K to 100K users.
```
- Schema: `refactoring-research.json`
- Command: `parallel-cli research run --text "<q>" --text-description "step-by-step reasoning" -o <name>`

## Growth Prompts

### Pricing Benchmarks
```
Research pricing for {CATEGORY} apps. Find: typical subscription prices,
free vs freemium vs paid split, trial lengths, annual discount percentages,
and regional pricing strategies. Focus on {PLATFORM}.
```
- Schema: `competitor-analysis.json` (pricing fields)
- Command: `parallel-cli research run --text "<q>" -o <name>`

### Onboarding Patterns
```
Research onboarding and first-run experience patterns for {CATEGORY} apps.
Find: permission request timing, time-to-value strategies, onboarding
flow lengths, and conversion rates from free to paid. Focus on apps
similar to {APP_DESCRIPTION}.
```
- Command: `parallel-cli research run "<q>" -o <name>` (or `parallel-cli extract <url>` for specific competitor URLs)

### Paywall Patterns
```
Research paywall and upgrade flow patterns for {CATEGORY} apps in the
{PRICE_RANGE} range. Find: paywall trigger points, design patterns,
trial vs freemium conversion data, and social proof strategies.
```
- Command: `parallel-cli research run "<q>" -o <name>`

## Audit Prompts

### Current Standards
```
What are the current {PLATFORM} app quality standards for {YEAR}?
Focus on: accessibility requirements, performance benchmarks, security
best practices, and App Store / Play Store review guidelines.
```
- Command: `parallel-cli search "<q>"` (fast factual lookup)

## Template Variables

| Variable | Source | Example |
|----------|--------|---------|
| `{APP_NAME}` | User input | "Mindspace" |
| `{CATEGORY}` | User input | "meditation", "fitness", "productivity" |
| `{APP_DESCRIPTION}` | User input | "guided meditation with sleep stories" |
| `{PLATFORM}` | Detected from project | "iOS", "Android", "Next.js", "Astro" |
| `{FRAMEWORK}` | Detected from project | "SwiftUI", "Compose", "Next.js 16", "Astro 5" |
| `{AUDIENCE}` | User input or research | "health-conscious millennials" |
| `{PRICE_RANGE}` | Research or user input | "$5-15/month" |
| `{URL}` | User input or from competitor research | "https://headspace.com" |
| `{N}` | Default 5, user can override | 5, 10 |
| `{YEAR}` | Current year | "2026" |
| `{USE_CASE}` | Detected from project | "real-time collaboration", "content management" |
