# linear-superpowers overlay

`plugins/linear-superpowers/` is shipped as a self-contained plugin, but it is maintained as:

1. an upstream sync from `obra/superpowers`, plus
2. a small Linear-specific overlay.

## Canonical overlay files

The actual plugin overrides live under `overlay/root/` and mirror the shipped plugin paths.

- `root/.claude-plugin/plugin.json`
- `root/.claude-plugin/marketplace.json`
- `root/.cursor-plugin/plugin.json`
- `root/package.json`
- `root/gemini-extension.json`
- `root/README.md`
- `root/hooks/session-start`
- `root/hooks/hooks.json`
- `root/commands/brainstorm.md`
- `root/commands/execute-plan.md`
- `root/commands/write-plan.md`
- `root/agents/code-reviewer.md`
- `root/references/approval-bounded-operator.md`
- `root/references/linear-cli-reference.md`
- `root/skills/executing-plans/**`
- `root/skills/linear-cowork/**`
- `root/skills/linear-cycle/**`
- `root/skills/linear-triage/**`
- `root/skills/writing-plans/**`

## Why everything local must live here

`sync-upstream.sh` rsyncs upstream over the plugin root with `--delete`, excluding
only `.git/`, `overlay/`, and the sync script itself. **Any locally-authored file
that is not mirrored under `overlay/root/` is deleted on the next sync.** Add new
local files here and to the list above at the same time you create them — not
afterwards.

Edit the copy under `overlay/root/`, never the shipped copy. The sync reapplies
the overlay last, so a direct edit to a shipped file is reverted on the next run.

## Workflow

Run:

- `plugins/linear-superpowers/scripts/sync-upstream.sh`

That script:

1. Verifies every path listed above still matches its shipped counterpart, and
   **aborts** if any has drifted (override with `SKIP_DRIFT_CHECK=1`).
2. Syncs the upstream base at the ref in `UPSTREAM-REF.txt`.
3. Rewrites shared skill references from `superpowers:` to `linear-superpowers:`.
4. Reapplies this overlay.