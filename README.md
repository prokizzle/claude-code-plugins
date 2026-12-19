# feeling-mindful-plugins

A Claude Code plugin marketplace with **14 plugins** and **72 skills** for premium app development, marketing, project management, and more.

## Quick Start

### Install the Marketplace

In a Claude Code session, add the marketplace, then install the plugins you want:

```text
/plugin marketplace add prokizzle/feeling-mindful-plugins
/plugin install premium-core@feeling-mindful-plugins
/plugin install premium-web@feeling-mindful-plugins
```

Or from your shell:

```bash
claude plugin marketplace add prokizzle/feeling-mindful-plugins
claude plugin install premium-core@feeling-mindful-plugins
```

Adding the marketplace does not install anything by itself. Run `/plugin` to browse all 14 plugins, and `/reload-plugins` if a newly installed plugin is not active yet.

The platform plugins (`premium-ios`, `premium-web`, and so on) call skills from `premium-core`, so install that one first. `marketing-skills` links into git submodules, which Claude Code fetches when it clones the marketplace (v2.1.295 or later).

### Clone for Development

```bash
git clone --recurse-submodules git@github.com:prokizzle/feeling-mindful-plugins.git
cd feeling-mindful-plugins

# If already cloned without submodules:
git submodule update --init --recursive
```

## Plugins

### Premium Platform Skills

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **premium-ios** | 4.7.4 | 2 | iOS 26+ orchestrator — Tuist, MVI + Factory, Liquid Glass, SwiftData, StoreKit 2, App Intents, Sentry |
| **premium-android** | 3.0.4 | 1 | Android orchestrator — Gradle, Orbit MVI + Hilt, Material 3, Lottie Compose, Play Billing 7+ |
| **premium-mobile** | 1.0.4 | 1 | iOS + Android via Expo — research, init, configure, create, refactor, audit, paywall orchestration |
| **premium-web** | 2.4.8 | 6 | Web orchestrator — Next.js, Astro, React Router, TanStack, API services, Tailwind UI + DaisyUI 5 |
| **premium-ipad** | 1.1.2 | 1 | iPadOS 26 — windowing, multitasking, menu bar, external display, pointer interaction |
| **premium-macos** | 1.1.2 | 1 | macOS Tahoe — AppKit + SwiftUI, Liquid Glass, window management, distribution |
| **premium-watch** | 2.1.5 | 1 | watchOS — Digital Crown, haptics, complications, Smart Stack, Live Activities |
| **premium-tvos** | 1.2.2 | 1 | tvOS 26 — focus engine, Siri Remote, 10-foot UI, Top Shelf |
| **premium-core** | 2.28.0 | 11 | Shared services — reasoning, research, growth CRO, humanize, audit, PR fix-all, babysit-prs, beads issue tracking |

### Cross-Platform

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **ios-to-android-port** | 1.6.1 | 1 | Plans iOS-to-Android ports: scans iOS codebase, maps to Android patterns, creates beads epics and issues |

### Marketing & Growth

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **marketing-skills** | 1.4.4 | 34 | Onboarding CRO, paywall design, pricing, churn prevention, referral, A/B testing, humanizer |

### Design & Frontend

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **font-tools** | 1.2.0 | 1 | Download Google Fonts for iOS/web, woff2 → ttf for iOS |
| **rooks** | 1.0.0 | 10 | Rooks React hooks library — orchestrator checks Rooks before writing custom hooks |

### Workflow & Project Management

| Plugin | Version | Skills | Description |
|--------|---------|--------|-------------|
| **jj-workflow** | 1.0.0 | 1 | jj (Jujutsu VCS) workflow — co-located with git, replaces staging/stash/rebase with simpler primitives |

## MCP Servers

Several plugins bundle MCP servers that are automatically configured when the plugin is installed:

| Plugin | Server | Runtime | Required env var | Purpose |
|--------|--------|---------|------------------|---------|
| premium-core | `thinking-graph` | npx | — | Session reasoning graph for structured thinking |
| premium-core | `knowledge-graph` | npx | — | Obsidian vault knowledge graph — search, links, centrality |
| premium-core | `context7` | npx | — | Library documentation lookup |
| premium-core | `better-icons` | npx | — | Icon search and recommendations |
| premium-core | `vibe-check` | npx | `GEMINI_API_KEY` | Architecture drift / vibe checks |
| premium-core | `auggie` | binary | — | Augment CLI bridge (requires `auggie` on PATH) |
| premium-ios | `bedrock-image` | uvx | AWS credentials (`AWS_PROFILE` if not the default) | Amazon Bedrock image generation, editing, upscaling |
| premium-mobile | `bedrock-image` | uvx | AWS credentials (`AWS_PROFILE` if not the default) | Amazon Bedrock image generation, editing, upscaling |

### API keys for MCP servers

The servers above that list a `Required env var` need that variable set
**in your shell environment** before launching Claude Code. They inherit
it automatically — there is no plugin-side wiring.

```bash
# In ~/.zshrc, ~/.bashrc, or your shell rc of choice:
export GEMINI_API_KEY="..."
```

Research is powered by [`parallel-cli`](https://parallel.ai) (a standalone CLI, not an MCP server).
Install it and authenticate once:

```bash
npm i -g parallel-cli          # or: pipx install parallel-cli
parallel-cli login             # device OAuth — or set: export PARALLEL_API_KEY="..."
parallel-cli auth              # verify
```

`thinking-graph` and `knowledge-graph` share one notes folder. It defaults to `~/.premium/vault`. To use your own
Obsidian vault, run `/plugin configure premium-core@feeling-mindful-plugins` and set **Obsidian vault path**.

Then restart Claude Code so the new env reaches the spawned MCP children.

> **Why no API keys in `plugin.json`?** `${env:...}` is not a placeholder that Claude Code
> expands in plugin manifests, so a value like `"${env:FOO_API_KEY}"` would reach the MCP server as
> literal text and fail with a 401. These plugins leave API keys out of the manifest, and the
> servers inherit them from the shell that started Claude Code.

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
- **Skill collection plugins** — Multiple independent skills users invoke directly (`marketing-skills`, `rooks`)
- **Tool plugins** — Skills + bundled MCP servers (`premium-core`, `premium-ios`)

### Cross-Plugin Dependencies

The orchestrator plugins reference skills from other plugins in this marketplace:

- `premium-ios` and `premium-android` invoke skills from `marketing-skills` (Phase 3.5 — growth CRO)
- `ios-to-android-port` references `premium-android` in generated beads and uses `premium-core:beads-plan` to create them
- `premium-core` provides shared reasoning, research, and audit skills to all premium plugins
- `marketing-skills` skills reference each other (most read `product-marketing-context`)

### Submodules

| Path | Upstream | Notes |
|------|----------|-------|
| `plugins/marketing-skills/upstream` | `coreyhaines31/marketingskills` | Skills symlinked from here |
| `plugins/marketing-skills/skills/humanizer/upstream` | `blader/humanizer` | Humanizer skill content |
| `packages/knowledge-graph` | `prokizzle/knowledge-graph` | Maintained fork of `obra/knowledge-graph`; bumped by moving the submodule pointer |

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

Plans the port without writing Android code — produces a beads epic with prioritized, tiered child beads:

```
Phase 1: Scan iOS codebase
Phase 2: Identify shared backend (reusable vs must-migrate)
Phase 3: Map features to Android-native patterns
Phase 4: Generate 5-tier implementation plan
Phase 5: Create beads epic + tier sub-epics + issues with blocking relationships (premium-core:beads-plan)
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

Web research via `parallel-cli` (`search` / `research run` / `extract` / `findall`) — market analysis, competitor scanning, and platform-specific investigation. Called automatically by all `premium-*` plugins during their research phase.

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
Phase 1: Gather (Sentry Seer + Copilot + any review bot + CodeQL + humans + CI failures)
Phase 2: Diagnose + fix (CRITICAL first, parallel subagents)
Phase 3: Commit → push → resolve threads → create beads for deferred items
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

  ios-to-android-port ──references──▶ premium-android + marketing-skills + premium-core (beads-plan)
```

## Setup Scripts

Some plugins include a `setup.sh` for installing dependencies:

```bash
# Font tools MCP server
plugins/font-tools/setup.sh

# Premium plugins (various CLI tools)
plugins/premium-ios/setup.sh
plugins/premium-android/setup.sh
plugins/premium-web/setup.sh
```

## Third-Party

This marketplace uses work by other authors. Some of it is linked as git submodules, and some is copied or adapted in this repo. All of it stays under its own license; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the full notices.

| Source | Author | License | How it is included | Used by |
|--------|--------|---------|--------------------|---------|
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | Corey Haines | MIT | Submodule | `marketing-skills` (most skills are symlinked from it) |
| [blader/humanizer](https://github.com/blader/humanizer) | Siqi Chen | MIT | Submodule | `marketing-skills` humanizer skill |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Next Level Builder | MIT | Copied and modified | `premium-web` design search script and data |
| [imbhargav5/rooks](https://github.com/imbhargav5/rooks) | Bhargav Ponnapalli | MIT | Adapted | `rooks` hook references |

## License

MIT, for the code written in this repo. Third-party work keeps its own licenses.
