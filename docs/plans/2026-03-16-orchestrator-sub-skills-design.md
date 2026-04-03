# Orchestrator Sub-Skills Design

## Overview

Break the monolithic orchestrator skills (`premium-ios-setup`, `premium-android-setup`, `premium-nextjs-setup`, `premium-astro-setup`) into focused, independently invocable verb-based sub-skills with a shared core plugin. Each verb detects project state before acting, and research from multiple providers (Firecrawl, Perplexity, Tavily) personalizes recommendations to the user's specific app category and market.

**Why:** The current single-skill orchestrators are too broad — users can't run just the piece they need, can't resume mid-flow, and get generic recommendations instead of market-informed ones.

## Architecture

### Approach: Verb-First with Smart Detection

Every verb skill follows: **Detect → Plan → Execute**.

- **Detect**: Scan the project, classify each area as `✗ missing`, `⚠ needs-work`, or `✓ good`
- **Plan**: Present findings to user, ask for confirmation of scope
- **Execute**: Run only what the user approved

### Plugin Map

#### `premium-core` (new)

Shared cross-platform skills + research infrastructure.

| Skill | Invocation | Purpose |
|-------|-----------|---------|
| `research` | `/premium-core research` | Multi-provider research router (Firecrawl, Perplexity, Tavily) |
| `growth` | `/premium-core growth` | CRO sequence — orchestrates marketing-skills in order |
| `humanize` | `/premium-core humanize` | Copy audit + humanizer invocation |
| `audit` | `/premium-core audit` | Cross-platform audit (accessibility, security, performance, copy) |

#### Per-Platform Plugins (premium-ios, premium-android, premium-nextjs, premium-astro)

Each gets the same 7 verb skills:

| Skill | Invocation | Purpose |
|-------|-----------|---------|
| `research` | `/premium-ios research` | Platform-specific research (wraps core, adds platform context) |
| `init` | `/premium-ios init` | Scaffold from scratch — deps, config, project structure |
| `configure` | `/premium-ios configure` | Configure existing project — signing, CLAUDE.md, env |
| `refactor` | `/premium-ios refactor` | Detect and fix — architecture, design, monetization |
| `create` | `/premium-ios create` | Create new — design system, animations, typography, assets |
| `audit` | `/premium-ios audit` | Platform-specific audit with area targeting |
| `full` | `/premium-ios full` | Smart orchestrator — chains all verbs with detection |

**Total: 7 skills × 4 platforms + 4 core = 32 skills across 5 plugins.**

## Detection System

### Areas Detected

| Area | iOS Signals | Android Signals | Next.js/Astro Signals |
|------|-----------|-----------------|----------------------|
| **infra** | `Project.swift`, `Tuist/` | `build.gradle.kts`, `libs.versions.toml` | `turbo.json`, `vercel.json` / `astro.config.mjs` |
| **architecture** | Factory imports, MVI 4-file pattern | Hilt annotations, Orbit imports | Service layer files, tRPC routers / Astro Actions |
| **design-tokens** | `ThemeProvider`, `ColorTokens` | Custom `MaterialTheme`, `ColorScheme` | CSS variables, `tailwind.config` |
| **typography** | `UIAppFonts`, font files, `WhiteLabelConfig.fontFamily` | Google Fonts provider, custom `Typography` | `@font-face`, font files, Tailwind typography |
| **animations** | Effect view modifiers, custom transitions | Lottie resources, Compose animations | Motion components, View Transitions |
| **icons** | SF Symbols count vs custom assets | Material Icons defaults vs custom drawables | Icon library imports, SVG assets |
| **copy** | SwiftUI `Text()` literals | `strings.xml`, Compose `Text()` | JSX text content, i18n files |
| **monetization** | `.storekit`, `StoreManager` | `BillingClient`, Play Billing deps | Stripe keys, billing package |
| **observability** | — | — | Sentry config, PostHog, Vercel Analytics |
| **security** | Keychain usage, entitlements | ProGuard, signing config | CORS, rate limiting, env audit |

### Status Classification

| Status | Meaning | Which verbs act |
|--------|---------|----------------|
| `✗ missing` | Doesn't exist | `init`, `create` |
| `⚠ needs-work` | Exists but has issues | `refactor`, `configure` |
| `✓ good` | Exists and passes checks | `audit` confirms, others skip |

### Verb × Status Matrix

| | ✗ Missing | ⚠ Needs Work | ✓ Good |
|---|-----------|-------------|--------|
| **init** | Create it | Skip | Skip |
| **configure** | Skip | Fix config | Skip |
| **refactor** | Skip | Refactor it | Skip |
| **create** | Create it | Skip | Skip |
| **audit** | Report as gap | Report issues | Report as passing |

## Research Layer — Multi-Provider

`/premium-core research` is a research router that selects providers based on query type and availability.

### Providers

| Provider | Best For | Tools | Fallback |
|----------|----------|-------|----------|
| **Firecrawl Agent** | Deep site analysis, structured extraction, design teardowns | `firecrawl_agent` MCP or `scripts/firecrawl-agent.sh` | curl script |
| **Perplexity** | Quick facts, market data, pricing, recent news | `perplexity_search`, `perplexity_research`, `perplexity_reason` | — |
| **Tavily** | Broad web search, competitor discovery, market scans | Tavily MCP tools | — |

### Provider Selection

| Query Type | Preferred Provider | Fallback |
|-----------|-------------------|----------|
| Broad market scan, top competitors | Perplexity research → Tavily | Static references |
| Specific site design teardown | Firecrawl agent | — |
| Pricing data, market benchmarks | Perplexity reason | Tavily |
| Latest framework versions | Perplexity ask (fast) | context7 MCP |
| Architecture best practices | Perplexity research | Static references |

### Graceful Degradation

```
All providers available → Use best match per query type
Only one provider       → Use it for everything
No providers            → Fall back to static references/ docs (current behavior)
```

No research provider is required. Skills work without them — they produce generic recommendations instead of personalized ones.

### Research → Decision Influence

| Research Data | Which Verb Uses It | How It Changes Behavior |
|--------------|--------------------|------------------------|
| Competitor color palettes | `create` (design) | Tokens start from category-appropriate palette |
| Competitor pricing | `create` (monetization), `growth` | Paywall pricing anchored to market |
| Competitor architecture | `refactor` | Recommendations cite industry patterns |
| Design quality ratings | `create` (design) | Bar calibrated to competitive landscape |
| Competitor weaknesses | `growth` | Positioning highlights real differentiators |
| Category UX patterns | `create`, `refactor` | Suggests domain-specific interactions |
| Competitor onboarding | `growth` | CRO references actual competitor flows |

## The `full` Orchestrator

`/premium-ios full` chains all verbs with detection and research. It's a thin dispatcher (~50 lines), not a reimplementation.

### Flow

```
full
 ├─ 1. research (if no prior research in .premium/)
 │    └─ Parallel queries across available providers
 │    └─ Output saved to .premium/research/
 │
 ├─ 2. detect ALL areas (one scan, cached to .premium/detection/)
 │    └─ Present full status matrix to user
 │    └─ Ask for confirmation
 │
 ├─ 3. init (only ✗ missing areas)
 │
 ├─ 4. configure (only ⚠ needs-work config)
 │
 ├─ 5. refactor (only ⚠ needs-work code)
 │
 ├─ 6. create (only ✗ missing creative assets)
 │
 ├─ 7. growth (delegates to /premium-core growth)
 │    └─ Skips already-completed marketing skills
 │
 ├─ 8. humanize (delegates to /premium-core humanize)
 │
 └─ 9. audit (full audit, verifies everything)
      └─ Final report: what was done, what remains, quality scores
```

### Key Behaviors

- **Research feeds decisions.** Firecrawl/Perplexity results available to every subsequent verb.
- **Detection is cached.** One scan, reused across verbs. Standalone verb invocations run their own detection.
- **User gates between major steps.** Pause after init/configure (verify build), after refactor/create (review changes).
- **Resume capability.** Detection checks actual project state, not a progress log. `full` can resume from where things left off.

## Research Persistence

Research results and detection state saved project-locally:

```
.premium/
├── research/
│   ├── competitors.json          # Competitor analysis results
│   ├── design-inspiration.json   # Design system teardowns
│   └── market-context.json       # Pricing, trends, gaps
├── detection/
│   └── status.json               # Latest detection scan results
└── config.json                   # User preferences, chosen theme, skipped areas
```

Added to `.gitignore`. Enables resume, cross-verb data sharing, and commercial product integration.

## File Structure

### `premium-core` (new plugin)

```
plugins/premium-core/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   ├── research/
│   │   └── SKILL.md
│   ├── growth/
│   │   └── SKILL.md
│   ├── humanize/
│   │   └── SKILL.md
│   └── audit/
│       └── SKILL.md
├── references/
│   ├── research-providers.md
│   ├── research-prompts.md
│   └── audit-checklist.md
└── scripts/
    ├── firecrawl-agent.sh
    └── schemas/
        ├── design-system-research.json
        ├── competitor-analysis.json
        └── refactoring-research.json
```

### Per-platform plugins (refactored — iOS as example)

```
plugins/premium-ios/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   ├── research/
│   │   └── SKILL.md
│   ├── init/
│   │   └── SKILL.md
│   ├── configure/
│   │   └── SKILL.md
│   ├── refactor/
│   │   └── SKILL.md
│   ├── create/
│   │   └── SKILL.md
│   ├── audit/
│   │   └── SKILL.md
│   └── full/
│       └── SKILL.md
├── references/
│   ├── mvi-pattern.md
│   ├── native-design-tokens.md
│   ├── native-theme-engine.md
│   ├── native-animations.md
│   ├── storekit-config.md
│   ├── tuist-config.md
│   ├── bedrock-assets.md
│   └── detection-rules.md        # NEW: signals per area
└── setup.sh
```

Same 7-skill structure for premium-android, premium-nextjs, premium-astro.

### Content Migration

| Current | New Location | Reason |
|---------|-------------|--------|
| Phase 3.5 (duplicated ×4) | `/premium-core growth` | Identical content, single source |
| Humanizer invocation (duplicated ×4) | `/premium-core humanize` | Same |
| `scripts/firecrawl-agent.sh` (repo root) | `plugins/premium-core/scripts/` | Scoped to owning plugin |
| Phase 1 instructions | `<platform>:init` | Split out |
| Phase 2 instructions | `<platform>:refactor` | Split out |
| Phase 3 instructions | `<platform>:create` | Split out |
| Phase 4 instructions | Split: `<platform>:init` (setup) + `<platform>:create` (paywall) | Setup vs creation |
| Phase 5 audit | `<platform>:audit` | Split out |
| `references/` files | Stay in platform plugins | Already platform-specific |

### Marketplace Registration

`.claude-plugin/marketplace.json` adds `premium-core`. Each platform plugin's `plugin.json` notes `premium-core` as a dependency.
