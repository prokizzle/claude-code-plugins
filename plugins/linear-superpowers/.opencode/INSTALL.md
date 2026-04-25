# Installing Linear-Superpowers for OpenCode

## Prerequisites

- [OpenCode.ai](https://opencode.ai) installed
- (Optional) [linear-cli](https://github.com/Finesssee/linear-cli) for full Linear workflow automation

## Installation

### Option 1: Global plugin (recommended)

Add to `~/.config/opencode/opencode.json`:

```json
{
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git"]
}
```

### Option 2: Local reference

If you have the repo locally, reference it directly:

```json
{
  "plugin": ["/path/to/feeling-mindful-plugins/plugins/linear-superpowers/.opencode/plugins/superpowers.js"]
}
```

Restart OpenCode. The plugin auto-installs — skills are discovered and bootstrap content is injected.

## Skills

The plugin auto-discovers skills from the `skills/` directory. Available skills:

| Skill | Purpose |
|-------|---------|
| `using-superpowers` | Bootstrap skill — always loaded |
| `brainstorming` | Design exploration before implementation |
| `writing-plans` | Create implementation plans from specs |
| `executing-plans` | Execute plans in parallel sessions |
| `subagent-driven-development` | Same-session parallel task execution |
| `systematic-debugging` | Root-cause-first debugging |
| `finishing-a-development-branch` | Merge/PR/cleanup decisions |
| `linear-triage` | Process Linear triage queue |
| `linear-cycle` | Sprint planning and execution |
| `linear-cowork` | Pair programming decomposition |
| `verification-before-completion` | Pre-commit verification |
| `requesting-code-review` | Code review workflow |
| `receiving-code-review` | Respond to review feedback |
| `dispatching-parallel-agents` | Parallel subagent dispatch |
| `using-git-worktrees` | Isolated branch workspaces |
| `writing-skills` | Create new skills |

## Commands

Slash commands available after installation:

```
/brainstorm        — Brainstorm ideas into designs
/write-plan        — Write implementation plan from spec
/execute-plan      — Execute a written plan
```

## Migrating from Claude Code

If you're coming from Claude Code's linear-superpowers plugin:

- **Skills**: Same content, different discovery path. Skills auto-load from `skills/`.
- **Hooks**: Session-start context (Linear team detection) works automatically via plugin.
- **Commands**: Same slash commands available as `/brainstorm`, `/write-plan`, `/execute-plan`.
- **Tools**: Claude Code tool names map to OpenCode equivalents (TodoWrite → todowrite, Task → @mention).

## Updating

```json
{
  "plugin": ["superpowers@git+https://github.com/obra/superpowers.git#v5.x.x"]
}
```

Pin a version for stability, or omit `#ref` for latest.

## Troubleshooting

### Skills not found
Use `skill` tool to list discovered skills. Verify the plugin loaded:
```bash
opencode run --print-logs "hello" 2>&1 | grep -i superpowers
```

### Linear CLI not detected
Set the team key manually:
```bash
export LINEAR_TEAM_KEY=YOUR_TEAM_KEY
```

### Tool mapping not working
Skills reference Claude Code tools. OpenCode equivalents are:
- `TodoWrite` → `todowrite`
- `Task` subagents → `@mention` syntax  
- `Skill` tool → OpenCode `skill` tool
