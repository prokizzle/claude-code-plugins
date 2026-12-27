# Skills-first reorganization

Status: approved by Nick on 2026-12-18.

## Why

The repository presents itself as plugins and MCP servers. The parts that get used are the skills and orchestrators: `pr-fix-all`, `reasoning` and `babysit-prs` account for nearly all use, and most platform plugins have none. The repository should lead with that work, contain only original work, and be installable from any agent that supports skills.

## Goals

- Every skill works when installed alone, with or without Claude Code.
- Two plugins, named for what they do.
- The documentation leads with skills and orchestrators, then installation.
- No bundled third-party skills or MCP servers.

## Non-goals

- Changing what the PR, beads, reasoning or coverage skills do.
- Changing the code of `packages/thinking-graph`, or its npm name.
- Keeping the old plugin names working. The public repository has no known users yet.

## Approaches considered

1. **Two plugins with self-contained skills (chosen).** Matches how the skills are used and fixes single-skill installation.
2. Rename the existing plugins in place. Less work, but leaves 14 plugins, and single-skill installation stays broken.
3. One plugin holding everything. Simplest to install, but mixes two unrelated purposes and loads every skill description for everyone.

## Design

### Plugins

| Plugin | Skills |
|---|---|
| `agent-workflows` | `pr-fix-all`, `babysit-prs`, `split-to-prs`, `total-coverage`, `reasoning`, `beads-cycle`, `beads-triage`, `beads-plan`, `port-planner`, `jj-workflow`, `claude-md-seed` |
| `anti-slop` | `makeover`, `design`, `humanize`, `audit` |

- Skills in use keep their names. The marketplace is renamed `prokizzle-skills`.
- `makeover` moves out of `reasoning` into its own skill. `reasoning` points to it.
- Platform rules live in `references/platforms/<platform>.md` inside `makeover` and `audit`, and load only for the detected platform. `design` keeps its own guidance in `references/platform-design/`.
- Commands, agents and hooks that support kept skills stay with the Claude Code plugin. Skills must work without them.

### Self-contained skills

- Each skill folder holds its own `references/` and `scripts/`. `SKILL.md` links to them with paths relative to the skill folder.
- No `${CLAUDE_PLUGIN_ROOT}` in skills. Files needed by more than one skill are copied into each, and CI checks that the copies are identical.
- A skill may recommend another skill, but must say what to do when it is not installed.

### Tools

- No MCP server is required. `thinking-graph` is documented as optional, and `reasoning` falls back to written notes without it.
- `context7`, `better-icons`, `vibe-check`, `auggie`, `bedrock-image` and `knowledge-graph` are no longer bundled. Skills refer only to the author's own servers, `thinking-graph` and `knowledge-graph`, and both stay optional.

### Removed

`marketing-skills`, `rooks`, `font-tools`, the app-building guides (init, configure, signing, paywalls, notifications, app generation), and the `premium-core` research, growth, full-stack, screenshots, observability, testing, setup and SourceKit-LSP guides. Git history keeps them. `humanize` is written fresh rather than adapted from `blader/humanizer`. Upstream marketing skills are credited with a link.

### Documentation

`README.md` order: what this is, the PR and reasoning orchestrators with examples, the skill catalog, installation for any agent, installation for Claude Code, optional tools, development. `CLAUDE.md` is updated to match.

### Checks

CI installs each skill alone and fails if a linked file is missing, a path leaves the skill folder, a shared copy differs, or a removed name is still referenced.
