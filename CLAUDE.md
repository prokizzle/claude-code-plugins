# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repo Is

A Claude Code plugin marketplace (`feeling-mindful-plugins`) containing 14 plugins. Users add it with `/plugin marketplace add prokizzle/feeling-mindful-plugins`, then install the plugins they want.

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
- **Skill collection plugins** (marketing-skills, rooks): Multiple independent skills users invoke directly.
- **Tool plugins** (font-tools): Skills plus setup scripts or bundled MCP servers declared in `plugin.json` under `mcpServers`.

### Submodules

Three git submodules bring in external code:
- `plugins/marketing-skills/upstream` → `coreyhaines31/marketingskills` (skills symlinked from here)
- `plugins/marketing-skills/skills/humanizer/upstream` → `blader/humanizer`
- `packages/knowledge-graph` → `prokizzle/knowledge-graph` (maintained fork of `obra/knowledge-graph`; bumped by moving the submodule pointer, never edited in place here)

After cloning, run `git submodule update --init --recursive`.

### Cross-Plugin Dependencies

The orchestrator plugins reference skills from other plugins in this marketplace:
- `premium-ios` and `premium-android` invoke skills from `marketing-skills` (Phase 3.5)
- `ios-to-android-port` references `premium-android` in generated beads and invokes `premium-core:beads-plan` to create them (Phase 5)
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
- **Migrations:** thinking-graph only — `migrations/*.sql`, applied in lexicographic order, idempotent (`IF NOT EXISTS`). knowledge-graph has no `migrations/` directory; it creates its schema in code (`src/lib/store.ts`) and ships only `dist`.
- **Path resolution:** All path env vars are expanded via `expandHome()` at startup (`~` → `homedir()`)
- **npm bin:** Entry point is the MCP server (`dist/index.js` or `dist/mcp/index.js`)
- **plugin.json:** Launched via `npx -y @feelingmindful/<name>@latest`
- **Local testing:**
  - thinking-graph: `npx tsx packages/thinking-graph/src/index.ts`
  - knowledge-graph: `npx tsx packages/knowledge-graph/src/mcp/index.ts`

## MCP Package Development

### Build & Test

```bash
# From packages/<name>/
npm run build      # Compile TypeScript → dist/
npm test           # Run Vitest test suite
npm run dev        # Watch mode (thinking-graph only)

# knowledge-graph CLI (inspect/query the vault index)
npm run cli
```

### Publishing

```bash
cd packages/<name>
npm run build
npm publish --access public
```

### Gotcha: Stale Caches

MCP servers launched via `npx -y @feelingmindful/<name>@latest` cache aggressively. After publishing a new version, all three of these steps are required:

1. **Clear npx cache** — `rm -rf ~/.npm/_npx/` (or target specific package dirs)
2. **Push commits to remote** — the plugin cache is fetched from remote git, not the local working tree
3. **Run `/reload-plugins`** in Claude Code to re-fetch the plugin cache

Skipping any step means Claude Code keeps running the old version even if `npm publish` succeeded.

## Version Control: jj (Jujutsu) + Git Co-location

This repo uses **jj** (Jujutsu VCS) co-located with git. Both tools share the same `.git/` store. jj is the preferred tool for local version control operations; git is used for remote operations and GitHub integration.

### Why jj

jj eliminates the three biggest friction points in AI-agent workflows:
1. **No index.lock** — parallel operations never fail on lock contention
2. **Automatic rebasing** — descendant commits rebase automatically when ancestors change
3. **First-class conflicts** — conflicts are data, not broken states. Never leaves the repo unrecoverable.

### Command Reference

Use jj commands instead of git commands for local operations:

| Operation | Use this (jj) | NOT this (git) |
|---|---|---|
| See what changed | `jj status` | ~~git status~~ |
| See diff | `jj diff` | ~~git diff~~ |
| See history | `jj log` | ~~git log~~ |
| Commit all changes | `jj commit -m "type: description"` | ~~git add -A && git commit~~ |
| Commit specific files | `jj commit -m "..." <paths>` | ~~git add <files> && git commit~~ |
| Split changes across commits | `jj split` | ~~git add -p~~ |
| Start new change | `jj new` | ~~git checkout -b~~ |
| Push to GitHub | `jj git push` | ~~git push~~ |
| Pull from GitHub | `jj git fetch && jj rebase -d main@origin` | ~~git pull~~ |
| Create a bookmark (branch) | `jj bookmark create <name>` | ~~git branch~~ |
| Amend current change | `jj squash` | ~~git commit --amend~~ |
| Stash work | Not needed — just `jj new` | ~~git stash~~ |
| Rebase onto main | `jj rebase -d main` (or automatic) | ~~git rebase main~~ |
| Resolve conflicts | Edit files normally, then `jj squash` | ~~git mergetool && git rebase --continue~~ |

### Commit Message Format

Same conventional commits format as git — jj doesn't change this:
```
<type>: <description>

<optional body>
```

### Pull Request Workflow

```bash
# 1. Create a bookmark for the PR branch
jj bookmark create feat/my-feature

# 2. Push to GitHub
jj git push

# 3. Create PR using gh CLI (unchanged)
gh pr create --title "feat: my feature" --body "..."
```

### Rules for AI Agents

1. **Prefer jj for all local operations** — status, diff, log, commit, split, squash
2. **Use git only for**: submodule operations (`git submodule`), and as fallback if jj command fails
3. **Never run `git add`** — jj tracks all changes automatically. There is no staging area.
4. **Never run `git stash`** — just `jj new` to start a fresh change, then `jj edit <prev>` to go back
5. **Never run `git rebase`** — jj rebases descendants automatically
6. **`jj git push` before `gh pr create`** — jj pushes git refs that GitHub understands
7. **Conflicts are safe** — if `jj status` shows conflicts, edit the files to resolve, then `jj squash`. No `--continue` needed.

### Escape Hatch

If something goes wrong with jj, git still works. The co-location means both tools read/write the same `.git/` store. You can always fall back to raw git commands — they will work. Run `jj git import` after any direct git operation to sync jj's state.

## Validation

```bash
# Check all plugins have plugin.json
find plugins -name "plugin.json" -path "*/.claude-plugin/*"

# Check marketplace.json lists all plugins
cat .claude-plugin/marketplace.json | jq '.plugins[].name'

# Verify submodules are initialized
git submodule status
```
