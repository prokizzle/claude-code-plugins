# Agent skills and orchestrators

**Block what fails silently. Ignore what fails loudly.**

When a command fails with an error, a coding agent reads the error and corrects itself. When a command gives a wrong answer that looks right, the agent builds on it. This repository is the setup I use to run software work with agents, and that rule decides what it should stop and what it should leave alone.

My own guard broke that rule. About 94% of its blocks in my sessions were on `--include=*.ts` and similar, which zsh already rejects with an error. Now it fixes those commands and lets them run, and blocks only what can fail silently. [The failure entry](docs/failures/unquoted-glob.md#what-the-guard-got-wrong) has the measurements.

It has skills for clearing pull requests, reasoning through decisions, working an issue queue, removing the signs that a machine wrote it, and keeping a product distinctive until it launches. They are plain Markdown, work with Claude Code, Codex, Cursor and other agents that support skills, and can be installed one at a time. No MCP server is required.

```bash
npx skills add prokizzle/claude-code-plugins --skill pr-fix-all
```

| | What it does | Here |
|---|---|---|
| **Guides** | Steer the agent before it acts | The [skills](#all-skills), such as `reasoning` and `beads-plan` |
| **Sensors** | Show it what went wrong afterwards | `pr-fix-all` collects reviews, failed checks and coverage gaps; `audit` and `makeover` inspect the result |
| **Enforcement** | Stops a command before it runs | Two [hooks](#what-it-does-to-your-machine-and-your-repository) in the Claude Code plugin |

"Guides" and "sensors" are Birgitta Böckeler's terms, from [Harness engineering](https://martinfowler.com/articles/harness-engineering.html). When an agent makes a silent mistake here, I record it in [`docs/failures`](docs/failures/README.md) with what now stops it.

[`docs/silent-failures`](docs/silent-failures/README.md) lists 20 common commands that can give a wrong answer without an error, such as `npm test | tail -5; echo $?`. Each has a script that proves it, and CI runs the scripts every week.

## Does it help?

Sometimes, if you ask for the skill by name. I ran six cases five times with the plugins and five times without:

| Prompt | Better | Same | Worse | Average cost |
|---|---|---|---|---|
| Names the skill | 2 | 4 | 0 | 1.8x |
| Does not name it | 0 | 5 | 1, within noise | 1.2x |

- **Name the skill you want.** Without that, Claude used one in only one of the six cases.
- **Four cases were too easy.** The model alone already got full marks, so they could not show a gain.
- **Only `reasoning`, `pr-fix-all` and `audit` were tested**, on one model. `babysit-prs` was not.

[`docs/evals`](docs/evals/README.md) has every case, the method and how to run it yourself.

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

Before launch, the `launch-different` skills run their own loop:

```text
 what it is              vision ──▶ VISION.md with a frozen mission
                              │
 what shipped lately     market-scan ──▶ dated scan, every signal cited
                              │
 does it stand out       viability ──▶ score from 0 to 100, with evidence
                              │
 under the bar           pivot ──▶ ranked changes; the owner chooses
                              │
 the planned date        launch-gate ──▶ ready, extend or decide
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

### Launch Different

| Skill | Use it to |
|---|---|
| [`vision`](plugins/launch-different/skills/vision/SKILL.md) | Write down who the product is for and what makes it different, with a mission that pivots cannot change |
| [`market-scan`](plugins/launch-different/skills/market-scan/SKILL.md) | Find what launched or changed in the market in the last 30 days, from public pages, with a link for every signal |
| [`viability`](plugins/launch-different/skills/viability/SKILL.md) | Score how distinctive the product is from 0 to 100, with the evidence for each part |
| [`pivot`](plugins/launch-different/skills/pivot/SKILL.md) | Get ranked changes to positioning, pricing or features, with their cost; nothing changes until you choose |
| [`launch-gate`](plugins/launch-different/skills/launch-gate/SKILL.md) | Decide whether to launch on the planned date, push the date, or rethink the idea |

The skills keep their state in the product's repository: `VISION.md` and a `.launch-different/` folder. Nothing runs in the background; to check weekly, run `market-scan` and `viability` on a schedule. `market-scan` needs a web search tool.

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

Installing as a plugin adds slash commands, three subagents, and hooks that catch shell mistakes, including some that give no error.

```text
/plugin marketplace add prokizzle/claude-code-plugins
/plugin install agent-workflows@prokizzle-skills
/plugin install anti-slop@prokizzle-skills
/plugin install launch-different@prokizzle-skills
```

Skills then carry the plugin's name, for example `/agent-workflows:pr-fix-all`.

### Requirements

The pull request skills need the [GitHub CLI](https://cli.github.com), signed in. The beads skills need `bd`; importing from Sentry also needs the [Sentry CLI](https://cli.sentry.dev). `jj-workflow` needs `jj`.

## What it does to your machine and your repository

Skills are instructions. Your agent's own permission settings decide which commands they may run. Two things need more care.

**The Claude Code plugin adds two hooks** that run before each shell command. Installing single skills adds none.

| Hook | Blocks | Allow it once | Turn it off |
|---|---|---|---|
| `bash-guard` | `gh pr view --json reviews`, `linear-cli --filter state.type=`, an unquoted glob as a separate word after `--include`, `--exclude`, `--glob` or `-g`, and `$?` read right after `\| tail` or `\| head`. Each can give a wrong answer without an error. It also **changes** one form: `--include=*.ts` becomes `--include=\*.ts`, and then runs under your normal permission rules. | Put `BASH_GUARD=off` in front of the command | `export BASH_GUARD=off` before you start Claude Code |
| `jj-guard` | `git add`, `commit`, `stash`, `rebase`, `merge`, `reset`, `cherry-pick`, `checkout -b` and `switch -c`, only in a repository with a `.jj` folder | Put `JJ_GUARD=off` in front of the command | `export JJ_GUARD=off` before you start Claude Code |

The hooks read the command and do not send or store it. They prevent mistakes and are **not a security boundary**. Both let the command run when they cannot read it or Node is missing, `bash-guard` does not understand all shell syntax, and an agent can use the bypass itself.

**`babysit-prs` acts without asking.** It:

- commits code changes of any size to pull requests, including refactors in files the pull request did not touch
- force-pushes pull request branches, with a lease, so it does not overwrite commits it has not seen
- replies to review comments by bots and people, and resolves their threads
- dismisses "changes requested" reviews by bots, but not by people
- merges pull requests, or turns auto-merge on or off
- downloads and runs the npm package `agent-reviews`

It does not push to a protected branch or to your repository's default branch, and it does not merge with `--admin`. If a pull request comes from a fork's own `main`, it can push to that branch when the author allows it. These limits are instructions and a script, so protect your default branch on GitHub as well. To choose what is fixed and approve the push, use `pr-fix-all`.

## What it costs in context

Claude Code loads the name and description of every installed skill and agent into each session, used or not. The rest of a skill loads only when it runs.

| Installed | Tokens in every session |
|---|---|
| `agent-workflows` | about 1,550 |
| `anti-slop` | about 540 |
| `launch-different` | about 620 |
| All three | about 2,710 |
| The 14 plugins that were here before | about 9,170 |

Most of the difference, about 5,630 tokens, is one plugin that bundled 34 marketing skills. Installing a single skill adds only its own description, about 60 to 220 tokens.

These are estimates by `claude plugin details <plugin>` in Claude Code 2.1.358, all from a new, signed-out configuration. My own signed-in setup shows about 40% more for the same plugins, so use them to compare, not to budget.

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
