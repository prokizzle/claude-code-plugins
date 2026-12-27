# Agent skills and orchestrators

Skills I use to run software work with coding agents: clearing pull requests, reasoning through decisions, working an issue queue, and removing the signs that a machine wrote it.

They are plain Markdown instructions. They work with Claude Code, Codex, Cursor and other agents that support skills, and each one can be installed on its own. No MCP server is required.

```bash
npx skills add prokizzle/claude-code-plugins --skill pr-fix-all
```

## Start here

An orchestrator is a skill that runs a whole job: it gathers the state, decides the order, hands pieces to subagents where the agent has them, and checks the result. These are the three I use most.

### `pr-fix-all`: clear one pull request

```text
Use pr-fix-all on this branch's PR
```

It collects review comments from people and bots, failed checks, deploy failures, code scanning alerts and coverage gaps into one list sorted by severity. You choose what to fix. It updates the branch, finds each root cause, fixes it, pushes, and answers the review threads.

### `babysit-prs`: keep every open pull request ready to merge

```text
Use babysit-prs
```

One sweep visits each open pull request once: it rebases stale branches, resolves clear conflicts, handles bot comments, fixes failing checks, and, when the pull request is green, merges it if GitHub already allows that, or else turns on auto-merge. It does not ask questions. Anything it cannot finish is reported as blocked, with the reason. In Claude Code, repeat it on a schedule:

```text
/loop 15m /agent-workflows:babysit
```

> `babysit-prs` force-pushes pull request branches and merges pull requests without asking. It does not merge into another open pull request's branch. It does not merge while a person's comment asks to wait. A pull request from a fork, or from an author without write access, first needs an approval from someone with write access. Read the skill before you run it on a repository you share.

### `reasoning`: work through a problem before acting

```text
Use reasoning to diagnose why the login test is flaky
Use reasoning to decide between polling and webhooks here
```

It recalls earlier decisions, reads how the code works today, frames the problem, and records the evidence behind its conclusion. `diagnose` looks for a root cause. `decide` compares options against the conventions the project already has.

## How they fit together

```text
 an idea or a bug        reasoning ──▶ a decision and its reasons
                              │
 a plan                  beads-plan ──▶ issues with dependencies
                              │
 an issue queue          beads-cycle ──▶ one branch and one PR per issue
                              │
 open pull requests      pr-fix-all (one) · babysit-prs (all)
                              │
 before you ship         makeover · audit · humanize
```

Use any of them alone. When a skill suggests another that you have not installed, it says what to do instead.

## All skills

### Agent workflows

| Skill | Use it to |
|---|---|
| [`pr-fix-all`](plugins/agent-workflows/skills/pr-fix-all/SKILL.md) | Fix every review comment, failed check and coverage gap on one pull request |
| [`babysit-prs`](plugins/agent-workflows/skills/babysit-prs/SKILL.md) | Keep all open pull requests ready to merge, without prompts |
| [`split-to-prs`](plugins/agent-workflows/skills/split-to-prs/SKILL.md) | Turn one large change into small, independent pull requests |
| [`total-coverage`](plugins/agent-workflows/skills/total-coverage/SKILL.md) | Close coverage gaps by fixing the design that makes code hard to test |
| [`reasoning`](plugins/agent-workflows/skills/reasoning/SKILL.md) | Diagnose a problem or make a decision, with the evidence recorded |
| [`beads-cycle`](plugins/agent-workflows/skills/beads-cycle/SKILL.md) | Work an issue queue in order with [beads](https://github.com/gastownhall/beads), including Linear and Sentry intake |
| [`beads-triage`](plugins/agent-workflows/skills/beads-triage/SKILL.md) | Turn vague issues into work that is ready to start |
| [`beads-plan`](plugins/agent-workflows/skills/beads-plan/SKILL.md) | Turn an implementation plan into an epic with dependencies |
| [`port-planner`](plugins/agent-workflows/skills/port-planner/SKILL.md) | Plan an Android port of an iOS app |
| [`jj-workflow`](plugins/agent-workflows/skills/jj-workflow/SKILL.md) | Use Jujutsu (`jj`) alongside Git with agents |
| [`claude-md-seed`](plugins/agent-workflows/skills/claude-md-seed/SKILL.md) | Write a project instruction file that points agents to current docs |

### Anti-slop

| Skill | Use it to |
|---|---|
| [`makeover`](plugins/anti-slop/skills/makeover/SKILL.md) | Find and fix AI-generated tells in code and interfaces |
| [`design`](plugins/anti-slop/skills/design/SKILL.md) | Choose a specific visual direction, or critique a generic one |
| [`humanize`](plugins/anti-slop/skills/humanize/SKILL.md) | Rewrite AI-sounding prose without changing its facts |
| [`audit`](plugins/anti-slop/skills/audit/SKILL.md) | Get a read-only report on accessibility, security, performance, structure, tests and copy |

`makeover` and `audit` detect the platform and load only its rules: web, iOS, iPadOS, macOS, watchOS, tvOS, Android or Expo.

## Install

### Any agent

The [`skills`](https://github.com/vercel-labs/skills) command finds the agents you have and installs for them.

```bash
npx skills add prokizzle/claude-code-plugins --list                  # see what is available
npx skills add prokizzle/claude-code-plugins --skill reasoning       # install one skill
npx skills add prokizzle/claude-code-plugins --skill pr-fix-all -g   # install for all projects
```

### By hand

Copy a folder from `plugins/<plugin>/skills/` into the folder your agent reads skills from. Each folder holds everything the skill needs.

### Claude Code

Installing as a plugin adds slash commands, two subagents, and hooks that catch shell mistakes that would otherwise fail silently.

```text
/plugin marketplace add prokizzle/claude-code-plugins
/plugin install agent-workflows@prokizzle-skills
/plugin install anti-slop@prokizzle-skills
```

Skills then carry the plugin's name, for example `/agent-workflows:pr-fix-all`.

### Requirements

The pull request skills need the [GitHub CLI](https://cli.github.com), signed in. The beads skills need `bd`; importing from Sentry also needs the [Sentry CLI](https://cli.sentry.dev). `jj-workflow` needs `jj`.

## Optional: reasoning that lasts between sessions

`reasoning` keeps written notes by default. To keep decisions between sessions, add my [`thinking-graph`](packages/thinking-graph) MCP server. In Claude Code:

```bash
claude mcp add thinking-graph -- npx -y @feelingmindful/thinking-graph
```

With [`knowledge-graph`](https://github.com/prokizzle/knowledge-graph), my fork of obra/knowledge-graph, it can also search an Obsidian vault by meaning and keyword. These are the only MCP servers the skills refer to, and both are optional.

## Optional: codebase search

Skills that need to understand a codebase use [Graphify](https://github.com/Graphify-Labs/graphify) when the project has a graph (`graphify-out/graph.json`), then any semantic search tool in the session, then text search.

## Coming from the old plugins?

The repository used to hold 14 plugins. The `premium-*` plugins, `ios-to-android-port` and `jj-workflow` were condensed into the two above. Their app setup, signing and paywall guides are gone, as are the bundled third-party skills and MCP servers; Git history has them. For marketing skills, go to the source: [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills).

## Contributing

See [CLAUDE.md](CLAUDE.md) for the layout, rules and checks.

## License

[MIT](LICENSE)
