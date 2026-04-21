# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repo Is

A Claude Code plugin marketplace (`feeling-mindful-plugins`) containing 8 plugins. Users add this as a marketplace in Claude Code settings to access all plugins.

## Architecture

### Discovery

Claude Code discovers plugins via `.claude-plugin/marketplace.json` at the repo root. **Every plugin must be registered here** or it won't appear in the Claude Code UI. This is the most common mistake when adding new plugins.

### Plugin Structure

Each plugin lives in `plugins/<name>/` and follows this layout:

```
plugins/<name>/
├── .claude-plugin/
│   └── plugin.json        # Required: name, description, version, author, keywords
├── skills/
│   └── <skill-name>/
│       └── SKILL.md        # Skill definition with YAML frontmatter (name, description)
├── references/              # Optional: heavy reference docs loaded by skills
└── setup.sh                 # Optional: installs CLI tools or dependencies
```

### Plugin Types

- **Orchestrator plugins** (premium-ios, premium-android, ios-to-android-port): Single master skill that walks through phases, invoking other skills/MCPs along the way. Reference docs are in `references/`.
- **Skill collection plugins** (marketing-skills): Multiple independent skills users invoke directly.
- **Tool plugins** (font-tools): Skills + bundled MCP servers declared in `plugin.json` under `mcpServers`.

### Submodules

Three git submodules bring in external code:
- `plugins/font-tools/font-mcp` → `Microck/font-mcp` (MCP server, needs `npm install && npm run build`)
- `plugins/marketing-skills/upstream` → `coreyhaines31/marketingskills` (skills symlinked from here)
- `plugins/marketing-skills/skills/humanizer/upstream` → `blader/humanizer`

After cloning, run `git submodule update --init --recursive`.

### Cross-Plugin Dependencies

The orchestrator plugins reference skills from other plugins in this marketplace:
- `premium-ios` and `premium-android` invoke skills from `marketing-skills` (Phase 3.5)
- `ios-to-android-port` references `premium-android-setup` in generated Linear issues
- `marketing-skills` skills reference each other (most read `product-marketing-context`)

## Adding a New Plugin

1. Create `plugins/<name>/.claude-plugin/plugin.json` with required fields
2. Create `plugins/<name>/skills/<skill>/SKILL.md` with YAML frontmatter
3. **Register in `.claude-plugin/marketplace.json`** — add an entry to the `plugins` array
4. If bundling an MCP server, add `mcpServers` to plugin.json using `${CLAUDE_PLUGIN_ROOT}` for paths

## Writing Skills

- SKILL.md frontmatter: only `name` and `description` fields, max 1024 chars total
- `description` must start with "Use when..." — triggers, not summaries
- Keep skills under 300 lines; move heavy reference to `references/` directory
- Use `references/` for code templates, API docs, pattern mappings (>50 lines)

## MCP Packages

Two MCP servers live in `packages/` and publish to the `@feelingmindful/` npm scope:

- `packages/thinking-graph` → `@feelingmindful/thinking-graph` — persistent reasoning graph
- `packages/knowledge-graph` → `@feelingmindful/knowledge-graph` — Obsidian vault knowledge graph

### Conventions

Both packages follow these conventions:

- **SQLite:** `better-sqlite3` with WAL mode, foreign keys, busy timeout (5000ms)
- **Migrations:** `migrations/*.sql`, applied in lexicographic order, idempotent (`IF NOT EXISTS`)
- **Path resolution:** All path env vars are expanded via `expandHome()` at startup (`~` → `homedir()`)
- **npm bin:** Entry point is the MCP server (`dist/index.js` or `dist/mcp/index.js`)
- **plugin.json:** Launched via `npx -y @feelingmindful/<name>@latest`
- **Local testing:** `npx tsx packages/<name>/src/index.ts` (or `src/mcp/index.ts`)

## Validation

```bash
# Check all plugins have plugin.json
find plugins -name "plugin.json" -path "*/.claude-plugin/*"

# Check marketplace.json lists all plugins
cat .claude-plugin/marketplace.json | jq '.plugins[].name'

# Verify submodules are initialized
git submodule status
```
