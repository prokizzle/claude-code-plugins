# Firecrawl Agent Research Scripts

Async firecrawl agent wrapper for orchestrator research and personalization.

## Setup

```bash
export FIRECRAWL_API_KEY="fc-your-key"
brew install jq  # if not installed
```

## Usage

### Basic research
```bash
./scripts/firecrawl-agent.sh --prompt "Find design system patterns for meditation apps"
```

### Structured output with schema
```bash
./scripts/firecrawl-agent.sh \
  --prompt "Analyze the top 5 meditation apps and their design systems" \
  --schema scripts/schemas/design-system-research.json \
  --max-credits 200
```

### Save to file
```bash
./scripts/firecrawl-agent.sh \
  --prompt "..." \
  --schema scripts/schemas/competitor-analysis.json \
  --output /tmp/research-results.json
```

### Check a running job
```bash
./scripts/firecrawl-agent.sh --status <agent-id>
```

## Schemas

| Schema | Use Case |
|--------|----------|
| `design-system-research.json` | Research app design patterns, colors, typography, premium indicators |
| `competitor-analysis.json` | Analyze competitors, pricing, features, market gaps |
| `refactoring-research.json` | Find architecture patterns, tech debt patterns, scaling concerns |

## Prompt Templates

### Phase 0 — App Domain Research
```
Research the top {N} apps in the {CATEGORY} category. For each app, analyze:
design patterns, color palette, typography, what makes them feel premium,
monetization model, and any identifiable tech stack. Focus on apps that
compete with {APP_NAME} which does {APP_DESCRIPTION}.
```

### Phase 2 — Architecture Research
```
Find current best practices for {FRAMEWORK} apps that handle {USE_CASE}.
Focus on: architecture patterns, common tech debt in AI-generated code,
scaling considerations, and recommended cloud services. The app is a
{APP_DESCRIPTION} targeting {AUDIENCE}.
```

### Phase 3 — Design System Research
```
Analyze the visual design and design system of {COMPETITOR_URL}. Extract:
color palette, typography choices, spacing patterns, component patterns,
animation style, and what makes their UI feel premium. Compare to industry
standards in the {CATEGORY} space.
```

### Phase 3.5 — Conversion Research
```
Research onboarding and paywall patterns for {CATEGORY} apps. Find:
successful paywall designs, onboarding flow patterns, trial vs freemium
conversion data, pricing psychology for {PRICE_RANGE} subscriptions.
Focus on apps similar to {APP_DESCRIPTION}.
```
