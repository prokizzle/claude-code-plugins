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
- `root/skills/linear-cowork/**`
- `root/skills/linear-cycle/**`
- `root/skills/linear-triage/**`

## Workflow

Run:

- `plugins/linear-superpowers/scripts/sync-upstream.sh`

That script syncs the upstream base, rewrites shared skill references from `superpowers:` to `linear-superpowers:`, and reapplies this overlay.