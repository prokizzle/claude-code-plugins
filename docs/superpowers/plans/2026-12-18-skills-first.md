# Skills-first Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reduce the repository to two plugins of original, self-contained skills, with documentation that leads with the skills.

**Architecture:** Each skill folder carries every file it needs. Files used by several skills have one source in `shared/`, copied by `scripts/sync-shared.mjs`. `scripts/check-skills.mjs` enforces both rules in CI.

**Tech Stack:** Markdown skills, Node 22 scripts with no dependencies, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-skills-first-design.md`

## Global Constraints

- Frontmatter has only `name` and `description`; `description` starts with "Use when"; 1024 characters at most.
- No `${CLAUDE_PLUGIN_ROOT}` and no `../` path inside a skill folder.
- `pr-fix-all`, `babysit-prs`, `split-to-prs`, `total-coverage` and the `beads-*` skills keep their behavior. Only paths, names and tool assumptions change.
- A skill that recommends another skill or an MCP tool says what to do without it.
- Removed names do not appear in `plugins/`: `premium-*`, `marketing-skills`, `rooks`, `feeling-mindful`. The npm name `@feelingmindful/thinking-graph` is allowed.
- No text copied from third-party skills.

## Review Focus

- One skill installed with `npx skills add --skill <name>`: every linked file is present.
- `thinking-graph` not installed: `reasoning` still completes using written notes.
- Platform not recognized by `makeover` or `audit`: the general rules still run, and the skill says no platform rules were loaded.
- Recommended skill not installed: the skill continues with the stated fallback.
- `shared/` file edited without running the sync: CI fails and names the stale copy.

## Tasks

### Task 1: Checker and shared-file sync
- Create `scripts/check-skills.mjs` exporting `checkSkillDir(dir) -> string[]`, `scripts/sync-shared.mjs` exporting `syncShared({root, check}) -> string[]`, `shared/manifest.json` (`{ "<file>": ["<skill dir>", ...] }`), and tests for both in `scripts/`. Add both to CI.

### Task 2: Move kept files, delete removed plugins
- Create `plugins/agent-workflows` and `plugins/anti-slop` with `plugin.json` 1.0.0. Move each skill's references into its folder with paths rewritten. Register both in `marketplace.json`, renamed `prokizzle-skills`. Move earlier design documents to `docs/archive/`.

### Task 3: Agent-workflows skills
- Make each skill pass `checkSkillDir`. `reasoning` loses `makeover`, points to the `anti-slop` skill, and gains a fallback without `thinking-graph`.

### Task 4: Anti-slop skills
- Write `makeover`, `design`, `humanize` and `audit`, with platform rules in `references/platforms/`.

### Task 5: Documentation
- Rewrite `README.md`, `CLAUDE.md` and `THIRD_PARTY_NOTICES.md` in the order the spec gives.

### Task 6: Verification
- `node --test 'scripts/*.test.mjs'`, both checkers, `claude plugin validate .`, and an isolated `npx skills add` of every skill, followed by an independent review.
