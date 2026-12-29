# CLAUDE.md

Guidance for agents and people working in this repository.

## What this is

Agent skills and orchestrators, published two ways: as single skills for any agent (`npx skills add`), and as three Claude Code plugins in the `prokizzle-skills` marketplace.

```text
plugins/
  agent-workflows/     pull requests, reasoning, beads, coverage, planning
  anti-slop/           makeover, design, humanize, audit
  launch-different/    vision, market-scan, viability, pivot, launch-gate
    skills/<name>/     SKILL.md plus its own references/ and scripts/
shared/                single source of files that several skills carry
scripts/               checks and the shared-file sync
packages/thinking-graph  optional MCP server, published to npm
docs/failures/         agent mistakes, each with its guardrail and test
docs/evals/            results with and without the plugins
docs/archive/          earlier designs, kept as history
```

## Rules

1. **A skill must work when installed alone.** Installers for other agents copy only the skill's folder. Link files relative to that folder. Never use `${CLAUDE_PLUGIN_ROOT}` or `../` in a skill.
2. **Edit `shared/`, not the copies.** `shared/manifest.json` lists which skills carry each file. Run `node scripts/sync-shared.mjs` after an edit.
3. **Every dependency has a fallback.** If a skill recommends another skill, an MCP tool, subagents or hooks, it says what to do without them.
4. **Original work only.** Link to other people's skills instead of bundling them.
5. **Frontmatter** has only `name`, equal to the folder name, and `description`, starting with "Use when": the situations that call for the skill, not a summary. 1024 characters at most.
6. Keep `SKILL.md` to the flow. Move long material to `references/` and say when to load it.

Commands, agents and hooks belong to the Claude Code plugin. They may call a skill, but a skill must not need them.

## Adding a skill

1. Choose the plugin: `agent-workflows` is for how work gets done, `anti-slop` is for the quality of the result, `launch-different` is for keeping a product distinctive before launch.
2. Create `plugins/<plugin>/skills/<name>/SKILL.md` following the rules above.
3. If another skill needs one of its files, move that file to `shared/` and list both skills in `shared/manifest.json`.
4. Name no MCP server except `thinking-graph` and `knowledge-graph`. For other services use a CLI, or describe the kind of tool.
5. Add the skill to the table in `README.md` and raise the plugin's version.
6. Run the checks, then install the skill alone in an empty folder and confirm that its files came with it: `npx skills add <path to this repository> --skill <name> -a codex -y --copy`.

Do not add skills under `.claude/skills/`: the installer offers them to everyone.

## Checks

CI runs all of these, and the thinking-graph tests. Run them before you push.

```bash
node --test 'scripts/*.test.mjs'
node scripts/validate-skills.mjs
node scripts/check-skills.mjs
node scripts/sync-shared.mjs --check
for target in . plugins/*/; do claude plugin validate --strict "$target"; done
```

A change to a plugin needs a higher version in both its `plugin.json` and `.claude-plugin/marketplace.json`, or installed copies will not update. Keep the skill tables in `README.md` current.

When an agent makes a mistake that gave no error, add an entry to `docs/failures/` with a guardrail and a test.

## Evals

Cases are in `plugins/<plugin>/evals/`. After a change to `reasoning`, `pr-fix-all` or `audit`, run them and update `docs/evals/`, also when the result is worse. They cost money and are not part of CI.

```bash
node scripts/run-evals.mjs --out <folder>           # prompts that do not name a skill
node scripts/run-evals.mjs --named --out <folder>   # prompts that ask for the skill
node scripts/eval-summary.mjs --gate <folder>/*.json
```

## thinking-graph

```bash
cd packages/thinking-graph
npm ci && npm test && npm run build
```

It publishes as `@feelingmindful/thinking-graph`. `npx` caches packages, so clear `~/.npm/_npx` to test a new release.

## Version control

Use conventional commits (`feat:`, `fix:`, `docs:`) and open a pull request against `main`. If the checkout has a `.jj/` folder, use `jj` for local operations; the `jj-workflow` skill has the commands.
