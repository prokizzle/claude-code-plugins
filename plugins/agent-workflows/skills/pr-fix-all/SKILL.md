---
name: pr-fix-all
description: Use when a PR has unresolved review comments from Sentry Seer, GitHub Copilot, other review bots, or human reviewers, OR when PR checks, coverage gates, or deploys are failing — gathers all feedback plus CI/deploy/coverage failures, diagnoses root causes, and fixes everything (including large refactors when the root cause requires them — does not defer "broader" or "out of scope" fixes to backlog) using subagent-driven-development
---

# PR Fix All

Gather every unresolved review comment on one PR (Sentry Seer, Copilot, any other review bot, human reviewers), plus failed CI checks and deploy failures, diagnose root causes, and systematically fix them all.

## Arguments

- **None (default)**: the open PR of the current branch.
- **A PR number** (optional): `123` works on that PR instead.

## Prerequisites

> **Reading JSON from `gh`:** every `gh` call below that emits JSON is prefixed with
> `NO_COLOR=1 CLICOLOR_FORCE=0`. Both are required — see
> `references/gh-json-output.md`. Without the second, a shell that
> exports `CLICOLOR_FORCE=1` returns ANSI-wrapped JSON and every parse below fails.

- `gh` CLI authenticated (`gh auth status`)
- An open PR: the current branch's, or the one whose number was given
- At least one review with unresolved comments, OR failing checks/deploys

### Optional helpers

Use each one when it is available. A missing helper never stops the run and is never a reason to defer a fix.

| Helper | When it is not available |
|---|---|
| `think`, `learn`, `research`, `recommend-skills` tools (MCP server from the npm package `@feelingmindful/thinking-graph`) | Keep the same facts, root causes and decisions in working notes, and put the ones worth keeping in the § 3.6 summary comment. For `research`, read the library's official docs. |
| `reasoning` skill | Fetch it with `npx skills use prokizzle/claude-code-plugins@reasoning`, or do the five steps in § 2.1 by hand. |
| `systematic-debugging`, `dispatching-parallel-agents`, `subagent-driven-development` (superpowers skills) | Fetch one with `npx skills use obra/superpowers@<name>`, or follow the steps written in this file. They are complete without the skill. |
| Subagents | Work through the tasks one at a time in this session, in severity order, with the same reviews after each. |
| `coverage-test-writer` agent | Use the fallback in `references/coverage.md`. |
| Beads (`bd`) | Do not ask about it. Deferred items go in the § 3.6 summary comment, and the final report says they are untracked. See § 3.4 in `references/closeout.md`. |

## Phase 1: Gather All Review Feedback

### 1.1 Find the PR

With a PR number, use it as `PR_NUM`. Without one, find the PR from the current branch:

```bash
HEAD_BRANCH=$(git branch --show-current)
if [ -z "$HEAD_BRANCH" ] && jj root >/dev/null 2>&1; then
  # In a jj repository git's HEAD is detached. Take the bookmark on @ or @- instead.
  HEAD_BRANCH=$(jj log --no-graph -r 'heads((@ | @-) & bookmarks())' \
    -T 'local_bookmarks.map(|b| b.name()).join("\n") ++ "\n"')
fi
echo "head branch: ${HEAD_BRANCH:-NONE}"

# Never run this with an empty name: `--head ""` is no filter at all and lists every open PR.
[ -n "$HEAD_BRANCH" ] && NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --head "$HEAD_BRANCH" --state open \
  --json number,title,headRefName,isCrossRepository,headRepositoryOwner
```

**Stop when the PR is not certain**: no branch name, more than one name, no open PR, more than one open PR, or one
from a fork whose owner is not `gh api user --jq .login` (`--head` matches names only, and a stranger's fork can use
the same name). Say which it was, and ask for a PR number or for a PR to be created. Never pick one from the list.

Then read the PR and **show the user its number, title, head branch and base branch before any write**: before
any push, comment, review request, dismissal or thread resolution. In a jj repository without a `.git` folder, put
`GIT_DIR=$(jj git root)` in front of `gh` until `start` has printed the worktree.

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view "$PR_NUM" \
  --json number,title,state,headRefName,baseRefName,isCrossRepository,url
```

- `state` is not `OPEN`: stop and say so.
- Otherwise make a temporary git worktree for the PR with `references/pr-branch.sh`, in git and in jj repositories alike:

```bash
PRB="<this skill's folder>/references/pr-branch.sh"   # run from the repo
bash "$PRB" start "$PR_NUM"
```

> **AFTER `start`, RUN EVERY COMMAND INSIDE THE WORKTREE IT PRINTS.** Begin each Bash call with
> `cd "/the/printed/path" &&`, written out in full. Use absolute paths below it for every file you read or edit, and
> give it to every subagent with "work only in this folder". Anything else edits the user's own files. Dependencies
> and ignored files such as `.env` are not there: install what a command needs.

**`local commits not on the PR` is not `none`**: show the user the list and ask: push them to the PR too, or leave them
out? `not checked` names a branch that may belong to the PR: ask the user to look at it. Leave out: do nothing. Push: `git cherry-pick <commits, oldest first>` in the worktree. A line marked `merge commit` cannot be cherry-picked like that: the user either leaves it out, or pushes their branch first, and then you run `leave` and `start` again. Never include them unasked. Uncommitted edits in the user's checkout are never included; say so if there are any.

**`start` prints `cannot push to this fork`**: tell the user before any fix, and ask whether to stop. The fixes could
only stay in the worktree; the PR's author has to allow edits by maintainers.

The script refuses to push to anything except the PR's head branch, or to a base, default or protected branch. On
`STOP: <reason>`, tell the user the reason and ask. If the PR `already has a worktree`, another session may be using it:
do not work in it or remove it unless the user says that none is. Never run `git push`, `jj git push` or `gh pr checkout` instead.

Keep the number, the head branch, the base branch with its commit (`BASE_SHA`) and the repository (`OWNER_REPO`). Shell
variables do not persist between an agent's Bash calls: set those you use, and `$PRB`, again at the top of each call.
An empty `$PR_NUM` must never reach a `gh` command.

Steps 1.2-1.6 — the gh/jq/GraphQL recipes for fetching bot reviews, Copilot suggestions, CodeQL alerts, human reviews, the coverage gap, failed checks and failed deploys: read `references/gathering.md`. Run them in order, then continue at 1.7.

### 1.7 Build Unified Issue List

Combine all sources into a single list, sorted by severity:

```
PR #123 — Unresolved Issues

| # | Source | Severity | Issue | File:Line |
|---|--------|----------|-------|-----------|
| 1 | Deploy | 🔴 CRITICAL | Build failed: Cannot find module './missing' | src/page.tsx:3 |
| 2 | CI: Tests | 🔴 CRITICAL | test "login flow" assertion failed | src/__tests__/auth.test.ts:42 |
| 3 | CodeQL | 🔴 CRITICAL | js/sql-injection: Query built from user input | src/api/query.ts:18 |
| 4 | CI: Coverage | 🔴 CRITICAL | Coverage gate failing: 72.3% covered (need 85%) | — |
| 5 | Sentry Seer | 🔴 CRITICAL | Auth check inverted | src/auth.ts:42 |
| 6 | Copilot | 🟠 HIGH | Missing null check | src/api/handler.ts:89 |
| 7 | CodeQL | 🟠 HIGH | js/prototype-pollution | src/utils.ts:55 |
| 8 | Human (@alice) | 🟠 HIGH | Race condition in cache | src/cache.ts:15 |
| 9 | CI: Lint | 🟡 MEDIUM | ESLint: no-unused-vars | src/utils.ts:3 |
| 10 | Sentry Seer | 🟡 MEDIUM | Unhandled rejection path in retry helper | src/net/retry.ts:61 |
| 11 | Copilot | 🔵 LOW | Naming convention | src/types.ts:12 |
```

Severity mapping:
- Deploy failures: always 🔴 CRITICAL (blocks preview/merge)
- CI build/test failures: 🔴 CRITICAL (blocks merge)
- CI coverage gate: 🔴 CRITICAL (blocks merge)
- CI lint/format: 🟡 MEDIUM
- Review bots: use the bot's own severity label when it emits one (Critical/High → CRITICAL, Medium → HIGH, etc.); when it doesn't, treat a concrete suggested change as HIGH and an informational note as MEDIUM
- Copilot: treat suggested changes as HIGH, informational as MEDIUM
- Human: treat requested changes as HIGH, comments as MEDIUM, suggestions as LOW

**Deduplication**: If a CI failure and a review comment point to the same file:line, merge them into one issue and note both sources.

### 1.8 Record in Thinking-Graph

Use the `think` tool to record the gathered state (no such tool: write the same line in your working notes):

```
think({
  thought: "PR #<NUM> has <N> unresolved issues: <breakdown by source and severity>",
  type: "code_fact",
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true
})
```

### 1.9 Request a Fresh Bot Review (if stale or missing)

A bot review is **stale** when its submission timestamp predates the head commit — the findings describe code that no longer exists, and acting on them wastes a fix cycle. Check for stale or missing bot reviews, re-request them, and re-fetch: read `references/stale-bot-reviews.md`. If a bot doesn't respond within a few minutes, proceed with what's there and note the staleness in the § 1.10 summary.

### 1.10 Present and Confirm

Show the PR title, its head branch and the unified table to the user. Ask (on cancel, run `bash "$PRB" leave "$PR_NUM"` and end):

> Found **N** unresolved issues (V check/deploy failures, W CodeQL, Y bot review, Z Copilot, A human).
>
> 1. **Fix all** — diagnose and fix every issue using subagent-driven-development
> 2. **Fix critical/high only** — skip medium and low severity
> 3. **Review each** — approve/skip per issue
> 4. **Cancel**

## Phase 1.5: Update Branch and Resolve Conflicts

Before diagnosing or fixing any review issues, ensure the branch is up to date with the PR's base branch. Stale branches cause false CI failures and merge conflicts that waste fix effort.

Steps 1.5.1-1.5.4 — checking branch status, rebasing onto the base branch, the conflict rules, and when the result may be pushed: read `references/conflicts.md`. The rebase stays in the worktree until § 3.2.

## Phase 2: Diagnose and Fix

### 2.1 Root-Cause Each Issue via Reasoning

For CRITICAL and HIGH issues, use the **`systematic-debugging`** methodology (superpowers) combined with the **`reasoning`** skill (diagnose mode) for structured root-cause analysis:

The reasoning flow will (by hand when the skill or thinking-graph is missing; the node types then are just labels in your notes):
1. **Recall** — check thinking-graph for prior knowledge about these files/patterns
2. **Frame** — record each issue as a `detection` node
3. **Reason** — read the affected code, trace the root cause, record as `code_fact` nodes
4. **Research** — if the root cause involves an unfamiliar API or library, use `research` tool
5. **Decide** — record the root cause + fix as a `decision` node with `addresses` edge to the detection

For MEDIUM and LOW issues, apply lightweight diagnosis:
1. Read the file and surrounding context
2. Hypothesize root cause
3. Verify the hypothesis explains the issue completely
4. Check for related instances of the same pattern

If the root cause reveals the issue is a symptom of a deeper problem, expand the fix scope.

### 2.2 Check for Relevant Skills

Use `recommend-skills`, or scan your agent's own list of installed skills, to find specialized skills that match the issue types:

```
recommend-skills({ area: "security" })      # For CodeQL security findings
recommend-skills({ verb: "audit" })          # For architectural issues
recommend-skills({ query: "accessibility" }) # For a11y findings
```

If a specialized skill exists (e.g., `security-review` for security issues, `axiom:axiom-accessibility` for a11y), invoke it for the relevant subset of issues before applying fixes. If none is installed, fix those issues directly. For a11y specifically there may also be an `axiom:accessibility-auditor` **agent** — dispatch that via the Agent tool rather than invoking it as a skill.

### 2.3 Create Implementation Plan

For each issue to fix, create a task:

```
Task N: Fix "[issue title]" in [file:line]
  Source: [Deploy|CI|CodeQL|<bot name>|Copilot|Human(@name)]
  Root cause: [from reasoning diagnose — the actual problem, not just the symptom]
  Fix strategy: [bot's structured fix instruction if present, suggestion if Copilot, description if human, error fix if CI]
  Related issues: [other issues in same file or same pattern]
  Test: [how to verify the fix]
```

### 2.4 Dispatch Fixes via Subagent-Driven-Development

Use the **`dispatching-parallel-agents`** pattern (superpowers) when fixes are independent (different files, different subsystems). Use the `subagent-driven-development` workflow (superpowers) for the actual dispatch:

For each task (in severity order, CRITICAL first):

1. **Dispatch implementer subagent** with:
   - The worktree path, and that all work happens in that folder: no other checkout, no new worktree
   - The specific issue details (file, line, description)
   - The root-cause diagnosis from 2.1
   - The fix instruction (agent prompt / suggestion / description)
   - Context: related code, imports, types

2. **Implementer applies the fix at the root cause**. Do NOT band-aid a symptom and leave the underlying problem to be filed as tech debt — that converts "fix it right" into "fix it later," which rarely happens. If the reviewer's comment or the CI failure points to a deeper structural problem, expand the fix to address the structure.

3. **Spec review**: Verify the fix addresses exactly what the reviewer asked for and the root cause it points to — no over-engineering beyond the root cause, no under-fixing that leaves the cause in place.

4. **Code quality review**: Standard quality gates. Refactored code must have tests proving behavior preservation.

5. **Mark task complete**, move to next issue

### 2.4.1 Escalating to a Larger Refactor (no scope-based deferral)

**Refactors are auto-actions, not deferrals.** When a fix requires more than the reviewer's literal suggestion — extracting a unit, splitting a class, threading a dependency, eliminating a duplicated pattern across files — do the refactor in this PR.

Trigger an escalation when any of these are true:

- The root-cause diagnosis (2.1) shows the bug is structural, not local
- A specialist agent (e.g. `coverage-test-writer`) returns `STOPPED: <scope reason>`
- The same pattern appears in multiple files (DRY violation, copy-paste bug)
- A reviewer's comment names a refactor explicitly ("this whole module should be split", "extract this", "this needs a proper abstraction")

Escalation procedure:

1. **Frame the refactor as a plan node** in the thinking-graph (`type: "decision"`) with `addresses` edges to the detections it resolves. Without thinking-graph, write the plan and the issues it resolves in your notes.
2. **Dispatch `subagent-driven-development`** (superpowers) with: the root cause, the target shape after the refactor, the files in scope, and the behavior-preservation contract (which tests must keep passing).
3. **Require behavior-preservation tests.** Either the existing test suite already covers the refactored behavior (verify by running it), or new characterization tests are written before the refactor lands.
4. **Update the PR title/description** if scope materially changed. Add a "Scope expanded" note: what was originally asked, what was actually done, why.
5. **Commit the refactor separately** from the targeted fixes when it's substantial: `refactor: <what>` followed by `fix: <original issue>`. Reviewers can read the refactor and the symptom-level fix as independent units.

Do NOT defer a refactor to a bead or any other backlog because it's "broader," "out of scope," or "too risky." Those are precisely the cases where backlog deferral creates the tech debt the user is trying to avoid. Only defer per the narrowed rules in § 3.4 (in `references/closeout.md`).

### 2.5 Handle Related Issues

If multiple issues touch the same file or same pattern:
- Group them into a single task to avoid conflicting edits
- Apply all fixes in one pass
- If the pattern repeats across multiple files, this is a refactor signal — escalate per § 2.4.1 to fix the pattern everywhere, not just on the lines reviewers happened to flag
- Note the grouping (and any refactor escalation) in the implementation plan

### 2.6 Run Build/Test

After all fixes are applied, run the project's own type check, build and tests in the worktree (`npx tsc --noEmit` and `npm test`, `swift build`, `pytest`, `go test ./...`). If tests fail, apply `reasoning` (diagnose mode) to the failure before continuing.

### 2.7 Execute Coverage Plan (if coverage gate is failing)

**Only run if** a Coverage Plan was built in § 1.4.2 (in `references/gathering.md`).

Dispatch the **`coverage-test-writer`** agent in parallel, one per file in the plan, then repeat until the local coverage run reaches the threshold. Read `references/coverage.md` for the task text, the verification loop, and what to do when the agent is not installed.

**Coverage tests and supporting refactors are auto-written.** Do NOT ask the user before writing tests OR refactoring source for testability. Gap size is not a stopping condition.

## Phase 3: Commit and Report

### 3.1 Single Consolidated Commit

```bash
cd "/the/printed/path"
git add <all-changed-files>
git commit -m "fix: resolve PR review comments and CI/deploy failures"
```

### 3.2 Push

Nothing is pushed before this question, not even a rebase, unless the user already said yes to a push in this run.
Ask user: "Push changes?" and name the target: the repository and branch that `start` printed. Say if the branch was rebased (a force-push).

- **Yes**: `bash "$PRB" push "$PR_NUM"`. Go on only when it prints `pushed <sha>` (or `nothing to push`, when no
  issue needed a code change), and use that sha in every reply. Tell the user to update their local branch: `git pull --rebase`, or `jj git fetch`.
- **No**, or the push stopped: keep the worktree, report its path and commit, and end here. Do not reply, resolve,
  dismiss or comment: the fixes are not on GitHub. A later yes needs only the same `push` command.

In every case, also after a `STOP`: if any output said auto-merge was turned off, report it. Do not turn it on again.

Steps 3.3-3.5 — resolving every thread you addressed, dismissing bot CHANGES_REQUESTED reviews via the REST endpoint, recording allowed deferrals (as beads when the repo uses `bd`), and the final merge-gate verification: read `references/closeout.md`. Run them before the summary comment.

### 3.6 Post Summary Comment

Post it only after the § 3.5 gate has run, because it reports bead ids, resolved threads and the gate's result.

```bash
gh pr comment $PR_NUM --body "$(cat <<'EOF'
## PR Issues Fixed

Resolved **N** issues across **M** files.

| # | Source | Issue | Status |
|---|--------|-------|--------|
| 1 | Deploy | Build failed: Cannot find module | ✅ Fixed |
| 2 | CI: Tests | login flow assertion failed | ✅ Fixed |
| 3 | CodeQL | js/sql-injection in query.ts | ✅ Fixed |
| 4 | CI: Coverage | Coverage gate: 72.3% → 86.1% | ✅ Fixed (3 tests added) |
| 5 | Sentry Seer | Auth check inverted | ✅ Fixed |
| 6 | Copilot | Missing null check | ✅ Fixed |
| 7 | @alice | Race condition in cache | ✅ Fixed |
| 8 | CI: Lint | Unused var in utils | ✅ Fixed |
| 9 | @bob | Feature-flag the new rollout path | ⏭️ Deferred → app-d4 (product decision) |

**Commit:** `<sha>`
**Branch:** `<branch>`

Root-cause diagnoses and fix reasoning recorded in thinking-graph.
EOF
)"
```

Without thinking-graph, replace the last line with the root causes themselves, one line each. Without beads, a deferred row's status is `⏭️ Deferred → untracked (<allowed reason>)`, with the full context below the table.

Then run `bash "$PRB" leave "$PR_NUM"` from the repo. If it stops, something was not pushed: tell the user what and where. Report the same result to the user. If `bd` is not installed and anything was deferred, say plainly that those deferrals are **untracked**: they exist only in the PR comment.

### 3.7 Record Learnings in Thinking-Graph

Use the `learn` tool to persist patterns found during the fix cycle. Without it, skip this step, or add the one or two learnings that matter to the § 3.6 comment:

```
learn({
  content: "<pattern or insight>",
  type: "pattern",  // or "insight", "tech_debt"
  relates: [
    { type: "addresses", targetId: "<detection nodeId from Phase 2.1>" }
  ]
})
```

- If multiple issues had the same root cause → record as `pattern`
- If a fix revealed a systemic issue → record as `tech_debt` with severity/effort/impact
- If a reviewer's feedback taught something new → record as `insight`
- If the same bot rule repeatedly fires → record as `pattern` noting which bot, which rule, and the project's idiomatic fix
