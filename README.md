# feeling-mindful-plugins

A Claude Code plugin marketplace with **15 plugins** and **77 skills** for premium app development, marketing, legal docs, project management, and more.

## Quick Start

### Install the Marketplace

Add this marketplace to your Claude Code settings (`~/.claude/settings.json`):

```json
{
  "plugins": {
    "marketplaces": [
      "https://github.com/feeling-mindful/feeling-mindful-plugins"
    ]
  }
}
```

Then restart Claude Code. All 15 plugins will appear in your plugin list.

### Clone for Development

```bash
git clone --recurse-submodules git@github.com:feeling-mindful/feeling-mindful-plugins.git
cd feeling-mindful-plugins

# If already cloned without submodules:
git submodule update --init --recursive
```

## Plugins

### Premium Platform Skills

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **premium-ios** | 4.0.1 | 1 | iOS 26+ orchestrator — Tuist, MVI + Factory, Liquid Glass, SwiftData, StoreKit 2, App Intents, Sentry |
| **premium-android** | 2.6.1 | 1 | Android orchestrator — Gradle, Orbit MVI + Hilt, Material 3, Lottie Compose, Play Billing 7+ |
| **premium-web** | 2.0.1 | 6 | Web orchestrator — Next.js, Astro, React Router, API services, Tailwind UI + DaisyUI 5 |
| **premium-ipad** | 1.0.1 | 1 | iPadOS 26 — windowing, multitasking, menu bar, external display, pointer interaction |
| **premium-macos** | 1.0.1 | 1 | macOS Tahoe — AppKit + SwiftUI, Liquid Glass, window management, distribution |
| **premium-watch** | 1.0.0 | 1 | watchOS — Digital Crown, haptics, complications, Smart Stack, Live Activities |
| **premium-tvos** | 1.0.1 | 1 | tvOS 26 — focus engine, Siri Remote, 10-foot UI, Top Shelf |
| **premium-core** | 1.11.0 | 3 | Shared services — reasoning, research, growth CRO, humanize, audit, PR fix-all |

### Cross-Platform

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **ios-to-android-port** | 1.5.1 | 1 | Plans iOS-to-Android ports: scans iOS codebase, maps to Android patterns, creates Linear issues |

### Marketing & Growth

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **marketing-skills** | 1.1.0 | 34 | Onboarding CRO, paywall design, pricing strategy, churn prevention, referral, A/B testing, humanizer |

### Design

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **font-tools** | 1.1.0 | 1 | Download Google Fonts for iOS/web, AI font advisor MCP server |

### Project Management

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **linear-superpowers** | 1.2.0 | 17 | Linear integration — triage, work cycles, plan-to-issue conversion, sprints, search |
| **trello-superpowers** | 1.1.0 | 3 | Trello-driven dev loops, autonomous board processing, scrum ceremonies |

## MCP Servers

Several plugins bundle MCP servers that are automatically configured when the plugin is installed:

| Plugin | Server | Runtime | Required env var | Purpose |
|--------|--------|---------|------------------|---------|
| premium-core | `thinking-graph` | npx | — | Session reasoning graph for structured thinking |
| premium-core | `context7` | npx | — | Library documentation lookup |
| premium-core | `better-icons` | npx | — | Icon search and recommendations |
| premium-core | `vibe-check` | npx | `GEMINI_API_KEY` | Architecture drift / vibe checks |
| premium-core | `firecrawl` | npx | `FIRECRAWL_API_KEY` | Web crawling / extraction |
| premium-core | `perplexity` | npx | `PERPLEXITY_API_KEY` | Web-grounded search & research |
| premium-core | `coderabbitai` | npx | `GITHUB_PAT` | CodeRabbit PR review integration |
| premium-core | `notebooklm` | npx | — | Google NotebookLM session research |
| fireplexity | `fireplexity` | npx | `FIRECRAWL_API_KEY` | Firecrawl-powered research with citations |
| fireplexity | `perplexity` | npx | `PERPLEXITY_API_KEY` | Perplexity fallback for the research chain |
| premium-ios | `bedrock-image` | uvx | (AWS creds) | Amazon Bedrock image generation, editing, upscaling (21 tools) |
| premium-ios | `aws-iam` | uvx | (AWS creds) | AWS IAM management |
| font-tools | `font-mcp` | node | — | AI font advisor (bundled, requires build) |

### API keys for MCP servers

The servers above that list a `Required env var` need that variable set
**in your shell environment** before launching Claude Code. They inherit
it automatically — there is no plugin-side wiring.

```bash
# In ~/.zshrc, ~/.bashrc, or your shell rc of choice:
export GEMINI_API_KEY="..."
export FIRECRAWL_API_KEY="..."
export PERPLEXITY_API_KEY="pplx-..."
export GITHUB_PAT="ghp_..."
```

Then restart Claude Code so the new env reaches the spawned MCP children.

> **Why no `${env:...}` placeholders in `plugin.json`?** Claude Code's
> plugin manifest loader does not expand any `${...}` substitution syntax
> in `mcpServers[].env` blocks (see [anthropics/claude-code#9427][cc9427]).
> Setting `"env": { "FOO_API_KEY": "${env:FOO_API_KEY}" }` ships the
> literal placeholder string to the MCP server as the API key, producing
> silent 401s. Plugins in this marketplace omit the `env` block entirely
> and rely on POSIX env inheritance from the parent Claude Code process.
>
> [cc9427]: https://github.com/anthropics/claude-code/issues/9427

## Architecture

### How It Works

```
.claude-plugin/marketplace.json    # Registry — Claude Code reads this to discover all plugins
  └─ plugins/<name>/
       ├─ .claude-plugin/plugin.json   # Plugin metadata, MCP server declarations
       ├─ skills/<skill>/SKILL.md      # Skill definitions (YAML frontmatter + content)
       ├─ references/                  # Heavy reference docs loaded on demand by skills
       └─ setup.sh                     # Optional: installs CLI tools or dependencies
```

### Plugin Types

- **Orchestrator plugins** — Single master skill that walks through phases, invoking other skills/MCPs along the way (`premium-ios`, `premium-android`, `premium-web`, etc.)
- **Skill collection plugins** — Multiple independent skills users invoke directly (`marketing-skills`, `linear-superpowers`)
- **Tool plugins** — Skills + bundled MCP servers (`font-tools`, `premium-core`, `premium-ios`)

### Cross-Plugin Dependencies

The orchestrator plugins reference skills from other plugins in this marketplace:

- `premium-ios` and `premium-android` invoke skills from `marketing-skills` (Phase 3.5 — growth CRO)
- `ios-to-android-port` references `premium-android` in generated Linear issues
- `premium-core` provides shared reasoning, research, and audit skills to all premium plugins
- `marketing-skills` skills reference each other (most read `product-marketing-context`)

### Submodules

| Path | Upstream | Notes |
|------|----------|-------|
| `plugins/font-tools/font-mcp` | `Microck/font-mcp` | MCP server; run `npm install && npm run build` |
| `plugins/marketing-skills/upstream` | `coreyhaines31/marketingskills` | Skills symlinked from here |
| `plugins/marketing-skills/skills/humanizer/upstream` | `blader/humanizer` | Humanizer skill content |
| `packages/knowledge-graph` | — | Knowledge graph package |

## Contributing

### Adding a New Plugin

1. Create the plugin directory:
   ```bash
   mkdir -p plugins/<name>/.claude-plugin
   mkdir -p plugins/<name>/skills/<skill-name>
   ```

2. Create `plugins/<name>/.claude-plugin/plugin.json`:
   ```json
   {
     "name": "<name>",
     "description": "What this plugin does",
     "version": "1.0.0",
     "author": { "name": "feeling-mindful" },
     "keywords": ["relevant", "keywords"],
     "license": "MIT"
   }
   ```

3. Create `plugins/<name>/skills/<skill-name>/SKILL.md` with YAML frontmatter:
   ```markdown
   ---
   name: skill-name
   description: Use when... (triggers, not summaries)
   ---

   # Skill content here
   ```

4. **Register in `.claude-plugin/marketplace.json`** — add an entry to the `plugins` array. This is the most common step people forget.

### Writing Skills

- Frontmatter fields: only `name` and `description` (max 1024 chars total)
- `description` must start with "Use when..." — these are trigger phrases, not summaries
- Keep skills under 300 lines
- Move heavy reference material (>50 lines) to `references/` directory

### Validation

```bash
# Check all plugins have plugin.json
find plugins -name "plugin.json" -path "*/.claude-plugin/*"

# Check marketplace.json lists all plugins
cat .claude-plugin/marketplace.json | jq '.plugins[].name'

# Verify submodules are initialized
git submodule status

# Count total skills
find plugins -name "SKILL.md" | wc -l
```

## Workflows

These plugins are designed to work together. Here are the most common workflows, from simple to comprehensive.

### Build a New iOS App (End-to-End)

```
/premium-ios full
```

The `full` sub-command detects your project state and chains all phases automatically:

```
research → init → configure → create → audit
    │                            │
    ▼                            ▼
/premium-core research     /premium-core growth
(market + competitor)      (onboarding CRO, paywall,
                            pricing — via marketing-skills)
```

You can also run phases individually: `/premium-ios research`, `/premium-ios init`, `/premium-ios create`, etc.

### Build a New Android App

```
/premium-android full
```

Mirrors the iOS flow with Android-native patterns (Gradle, Hilt, Orbit MVI, Material 3, Compose):

```
research → init → configure → create → audit
    │                            │
    ▼                            ▼
/premium-core research     /premium-core growth
```

### Build a New Web App

```
/premium-web full
```

Starts with idea exploration and stack selection, then routes to the right framework:

```
explore → design → [framework dispatch] → launch
  │         │              │
  ▼         ▼              ▼
stack    DaisyUI 5     /premium-web nextjs
matrix   + Tailwind    /premium-web astro
         UI refs       /premium-web react-router
                            │
                            ▼
                    /premium-core growth
                    (CRO, SEO, content, launch)
```

### Port an iOS App to Android

```
/ios-to-android-port
```

Plans the port without writing Android code — produces a Linear project with prioritized issues:

```
Phase 1: Scan iOS codebase
Phase 2: Identify shared backend (reusable vs must-migrate)
Phase 3: Map features to Android-native patterns
Phase 4: Generate 5-tier implementation plan
Phase 5: Create Linear project + issues with blocking relationships
              │
              ▼
         Tier 1 references /premium-android full
         Tier 4 references marketing-skills for CRO
```

### Research Before Building

Every platform plugin delegates research to the shared core:

```
/premium-core research
```

Multi-provider research using Perplexity + Firecrawl — market analysis, competitor scanning, and platform-specific investigation. Called automatically by all `premium-*` plugins during their research phase.

### Growth & Conversion Optimization

```
/premium-core growth
```

Orchestrates the full `marketing-skills` surface for any platform:

```
/premium-core growth
    │
    ├── onboarding-cro      (first-run experience)
    ├── paywall-upgrade-cro  (monetization screens)
    ├── pricing-strategy     (plan structure)
    ├── churn-prevention     (retention)
    ├── referral-programs    (viral loops)
    ├── ab-testing           (experiment design)
    └── humanizer            (rewrite AI-sounding copy)
```

### Fix All PR Issues at Once

```
/premium-core pr-fix-all
```

Gathers unresolved issues from all sources, fixes them in priority order:

```
Phase 1: Gather (CodeRabbit + Copilot + CodeQL + humans + CI failures)
Phase 2: Diagnose + fix (CRITICAL first, parallel subagents)
Phase 3: Commit → push → resolve threads → create Linear issues for deferred items
```

### Structured Reasoning

```
/premium-core reasoning
```

For non-trivial decisions — uses the thinking-graph MCP to build a connected reasoning chain:

```
Recall → Frame → Reason → Research/Find-Skills → Decide → Learn
```

### Cross-Plugin Dependency Map

```
                         ┌──────────────┐
                         │ premium-core │  ← shared services hub
                         └──────┬───────┘
                    ┌───────────┼───────────┐
                    │           │           │
              ┌─────▼────┐ ┌───▼────┐ ┌────▼─────┐
              │premium-ios│ │premium-│ │premium-  │  ... and watch, tvos,
              │           │ │android │ │web       │      macos, ipad
              └─────┬─────┘ └───┬────┘ └────┬─────┘
                    │           │           │
                    └───────────┼───────────┘
                                │
                    ┌───────────▼───────────┐
                    │   marketing-skills    │  ← CRO, paywall, onboarding
                    └───────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │   Tailwind UI         │  ← external library (web)
                    └───────────────────────┘

  ios-to-android-port ──references──▶ premium-android + marketing-skills + linear-superpowers
```

## Setup Scripts

Some plugins include a `setup.sh` for installing dependencies:

```bash
# Font tools MCP server
plugins/font-tools/setup.sh

# Premium plugins (various CLI tools)
plugins/premium-core/setup.sh
plugins/premium-ios/setup.sh
plugins/premium-android/setup.sh
plugins/premium-web/setup.sh
```

## License

MIT
