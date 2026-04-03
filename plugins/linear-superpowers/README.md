# Linear Superpowers

Linear Superpowers extends [Superpowers](https://github.com/obra/superpowers) with a Linear-first operating model for Claude Code. It connects Linear's issue tracking with the Superpowers development workflow so your coding agent can triage issues, shape reviewable execution packets, work through prioritized backlogs inside approval boundaries, and sync verified outcomes back to Linear.

This plugin is now maintained as a **thin overlay on top of upstream Superpowers**. The shipped plugin stays self-contained for marketplace users, while `overlay/` and `scripts/sync-upstream.sh` keep future upstream updates repeatable.

Canonical workflow reference: `references/approval-bounded-operator.md`

## What's Different from Superpowers?

This plugin includes all the core Superpowers skills (brainstorming, TDD, subagent-driven development, etc.) plus a Linear operating model centered on three Linear-specific skills:

- **linear-triage** — Process the Linear triage queue. Brainstorms each item into an execution-ready issue with title, background, acceptance criteria, sizing/dependency notes, label, and priority. Rejects or merges duplicates.

- **linear-cycle** — Continuous development loop. Pulls the highest-priority ready issue, checks that it fits the current approval envelope, executes it, verifies the result, syncs back to Linear, then pulls the next one.

- **linear-cowork** — Convert implementation plans into Linear projects and issues. Owns the plan-preview, approval, issue-creation, and shared Linear-sync conventions that all Linear skills follow.

## How It Works

The Linear skills layer on top of the standard Superpowers workflow:

1. **Intake / Triage** → `linear-triage` processes your queue, turning accepted items into execution-ready issues or routing them for decomposition
2. **Brainstorm** → Design refinement through questions, saved as a design document
3. **Plan** → Break work into bite-sized tasks with exact file paths, dependencies, verification, approval boundaries, and sync expectations
4. **Preview / Approve** → `linear-cowork` previews the project + issue structure before mutating Linear
5. **Create issues** → Approved plan tasks become tracked Linear issues/projects
6. **Execute** → `linear-cycle` or a direct execution skill runs work inside the approved envelope
7. **Review / Verify** → Two-stage review plus concrete evidence from tests/build/checks
8. **Sync / Finish** → Update Linear with factual outcomes, then verify tests, merge/PR, clean up

Linear remains the source of truth throughout. Every piece of work flows through a tracked issue, but execution is explicitly bounded by approval gates and verification evidence.

## Operating Model

- **Plan deeply before acting** — plans should be reviewable execution packets, not vague checklists.
- **Approve meaningful mutations** — dependency installs, broad refactors, project reshaping, and other risky moves should pause for approval.
- **Verify before sync** — don’t imply completion in Linear until the promised checks have actually run.
- **Sync back concisely** — issue updates should say what changed, what verified it, and what remains blocked or follow-up.

## Prerequisites

The Linear skills require the [Linear MCP server](https://github.com/linear/linear-mcp) to be installed and authenticated. See `skills/linear-cowork/setup-guide.md` for setup instructions.

## Installation

Install as a Claude Code plugin:

```bash
/plugin marketplace add prokizzle/linear-superpowers
/plugin install linear-superpowers@linear-superpowers
```

### Verify Installation

Start a new session and ask to "process the triage queue" or "work through my Linear issues." The agent should invoke the relevant Linear skill.

## All Skills

### Linear Integration
- **linear-triage** — Process triage queue into execution-ready issues
- **linear-cycle** — Approval-bounded issue execution loop with verification + Linear sync
- **linear-cowork** — Plan preview, issue creation, and shared Linear conventions

### Development Workflow
- **brainstorming** — Socratic design refinement
- **writing-plans** — Operator-ready implementation planning
- **executing-plans** — Bounded plan execution with approval stops
- **subagent-driven-development** — Per-task subagent execution with two-stage review
- **dispatching-parallel-agents** — Concurrent subagent workflows

### Testing & Debugging
- **test-driven-development** — RED-GREEN-REFACTOR cycle
- **systematic-debugging** — 4-phase root cause process
- **verification-before-completion** — Verify before declaring success

### Collaboration
- **requesting-code-review** — Pre-review checklist
- **receiving-code-review** — Responding to feedback
- **using-git-worktrees** — Parallel development branches
- **finishing-a-development-branch** — Merge/PR decision workflow

### Meta
- **writing-skills** — Create new skills following best practices
- **using-superpowers** — Introduction to the skills system

## Philosophy

- **Linear is the source of truth** — All work flows through tracked issues
- **Approval-bounded autonomy** — Proceed autonomously only inside a reviewable, approved envelope
- **Test-Driven Development** — Write tests first, always
- **Systematic over ad-hoc** — Process over guessing
- **Complexity reduction** — Simplicity as primary goal
- **Evidence over claims** — Verify before declaring success

## Contributing

1. Fork the repository
2. Create a branch for your skill
3. Follow the `writing-skills` skill for creating and testing new skills
4. Submit a PR

See `skills/writing-skills/SKILL.md` for the complete guide.

## Upstream

This project is built on top of [Superpowers](https://github.com/obra/superpowers) by [Jesse Vincent](https://github.com/obra). If Superpowers has helped you, consider [sponsoring his opensource work](https://github.com/sponsors/obra).

## License

MIT License — see LICENSE file for details

## Support

- **Issues**: https://github.com/prokizzle/linear-superpowers/issues
- **Upstream Superpowers**: https://github.com/obra/superpowers
