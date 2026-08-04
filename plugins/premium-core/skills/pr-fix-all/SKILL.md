---
name: pr-fix-all
description: Use when a PR has unresolved review comments from Sentry Seer, GitHub Copilot, other review bots, or human reviewers, OR when PR checks, coverage gates, or deploys are failing — gathers all feedback plus CI/deploy/coverage failures, diagnoses root causes, and fixes everything (including large refactors when the root cause requires them — does not defer "broader" or "out of scope" fixes to backlog) using subagent-driven-development
---

# PR Fix All

Gather every unresolved review comment on the current PR (Sentry Seer, Copilot, any other review bot, human reviewers), plus failed CI checks and deploy failures, diagnose root causes, and systematically fix them all.

## Prerequisites

> **Reading JSON from `gh`:** every `gh` call below that emits JSON is prefixed with
> `NO_COLOR=1 CLICOLOR_FORCE=0`. Both are required — see
> `${CLAUDE_PLUGIN_ROOT}/references/shared/gh-json-output.md`. Without the second, a shell that
> exports `CLICOLOR_FORCE=1` returns ANSI-wrapped JSON and every parse below fails.

- `gh` CLI authenticated (`gh auth status`)
- Current branch has an open PR
- At least one review with unresolved comments, OR failing checks/deploys

## Phase 1: Gather All Review Feedback

### 1.1 Find the PR

```bash
PR_NUM=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --head "$(git branch --show-current)" --state open --json number --jq '.[0].number')
```

If no PR found, ask user to create one first.

Steps 1.2-1.6 — the gh/jq/GraphQL recipes for fetching bot reviews, Copilot suggestions, CodeQL alerts, human reviews, the coverage gap, failed checks and failed deploys: read `${CLAUDE_PLUGIN_ROOT}/references/pr-fix-all/gathering.md`. Run them in order, then continue at 1.7.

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

Use the `think` tool to record the gathered state:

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

A bot review is **stale** when its submission timestamp predates the head commit — the findings describe code that no longer exists, and acting on them wastes a fix cycle.

```bash
HEAD_TIME=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view $PR_NUM --json commits \
  --jq '.commits[-1].committedDate')

OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')

NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/$OWNER_REPO/pulls/$PR_NUM/reviews" \
  | jq --arg head "$HEAD_TIME" '[.[]
      | select(.user.login | test("\\[bot\\]$"))
      | {bot: .user.login, id: .id, at: .submitted_at, stale: (.submitted_at < $head)}]'
```

Two things this deliberately avoids: `gh --jq` takes exactly one argument (there is no `gh --arg`), so the variable has to reach a real `jq` process; and `gh pr view --json reviews` comes from GraphQL, which strips the `[bot]` suffix from `author.login` and returns a `PRR_…` node ID instead of the numeric review `id`. REST gives both correctly.

If a configured review bot has no review at all, or its latest review is stale, re-request it and wait before fixing:

```bash
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
NO_COLOR=1 CLICOLOR_FORCE=0 gh api -X POST "repos/$OWNER_REPO/pulls/$PR_NUM/requested_reviewers" \
  -f 'reviewers[]=<bot-login-WITH-the-[bot]-suffix>'
```

Keep the `[bot]` suffix — the requestable account is the suffixed login. `users/seer-by-sentry` 404s while `users/seer-by-sentry[bot]` resolves to a Bot account, and dropping the suffix on Copilot's login resolves to an unrelated organization.

If a bot doesn't accept a review request this way, it exposes a comment trigger instead — check that bot's own docs for the phrase rather than guessing one.

Then re-fetch via § 1.2 (in `references/pr-fix-all/gathering.md`). If the bot doesn't respond within a few minutes, proceed with what's already there and note the staleness in the § 1.10 summary — do not block the whole fix cycle on a bot.

### 1.10 Present and Confirm

Show the unified table to the user. Ask:

> Found **N** unresolved issues (V check/deploy failures, W CodeQL, Y bot review, Z Copilot, A human).
>
> 1. **Fix all** — diagnose and fix every issue using subagent-driven-development
> 2. **Fix critical/high only** — skip medium and low severity
> 3. **Review each** — approve/skip per issue
> 4. **Cancel**

## Phase 1.5: Update Branch and Resolve Conflicts

Before diagnosing or fixing any review issues, ensure the branch is up to date with the default branch. Stale branches cause false CI failures and merge conflicts that waste fix effort.

Steps 1.5.1-1.5.4 — checking branch status, rebasing onto the default branch, the conflict auto-resolve rules, and force-pushing: read `${CLAUDE_PLUGIN_ROOT}/references/pr-fix-all/conflicts.md`.

## Phase 2: Diagnose and Fix

### 2.1 Root-Cause Each Issue via Reasoning

For CRITICAL and HIGH issues, use **`npx skills use obra/superpowers@systematic-debugging`** methodology combined with **`npx skills use feeling-mindful/feeling-mindful-plugins@reasoning`** (diagnose mode) for structured root-cause analysis:

The reasoning flow will:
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

Use `recommend-skills` to find specialized skills that match the issue types:

```
recommend-skills({ area: "security" })      # For CodeQL security findings
recommend-skills({ verb: "audit" })          # For architectural issues
recommend-skills({ query: "accessibility" }) # For a11y findings
```

If a specialized skill exists (e.g., `security-review` for security issues, `axiom:axiom-accessibility` for a11y), invoke it for the relevant subset of issues before applying fixes. For a11y specifically there is also an `axiom:accessibility-auditor` **agent** — dispatch that via the Agent tool rather than invoking it as a skill.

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

Use **`npx skills use obra/superpowers@dispatching-parallel-agents`** pattern when fixes are independent (different files, different subsystems). Use `npx skills use obra/superpowers@subagent-driven-development` workflow for the actual dispatch:

For each task (in severity order, CRITICAL first):

1. **Dispatch implementer subagent** with:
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

1. **Frame the refactor as a plan node** in the thinking-graph (`type: "decision"`) with `addresses` edges to the detections it resolves.
2. **Dispatch `npx skills use obra/superpowers@subagent-driven-development`** with: the root cause, the target shape after the refactor, the files in scope, and the behavior-preservation contract (which tests must keep passing).
3. **Require behavior-preservation tests.** Either the existing test suite already covers the refactored behavior (verify by running it), or new characterization tests are written before the refactor lands.
4. **Update the PR title/description** if scope materially changed. Add a "Scope expanded" note: what was originally asked, what was actually done, why.
5. **Commit the refactor separately** from the targeted fixes when it's substantial: `refactor: <what>` followed by `fix: <original issue>`. Reviewers can read the refactor and the symptom-level fix as independent units.

Do NOT defer a refactor to Linear because it's "broader," "out of scope," or "too risky." Those are precisely the cases where backlog deferral creates the tech debt the user is trying to avoid. Only defer per the narrowed rules in § 3.5 (in `references/pr-fix-all/closeout.md`).

### 2.5 Handle Related Issues

If multiple issues touch the same file or same pattern:
- Group them into a single task to avoid conflicting edits
- Apply all fixes in one pass
- If the pattern repeats across multiple files, this is a refactor signal — escalate per § 2.4.1 to fix the pattern everywhere, not just on the lines reviewers happened to flag
- Note the grouping (and any refactor escalation) in the implementation plan

### 2.6 Run Build/Test

After all fixes applied:

```bash
# Detect project type and run appropriate checks
# TypeScript: npm test / npx tsc --noEmit
# Swift: tuist build / swift build
# Python: pytest
# Go: go test ./...
```

If tests fail, apply `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (diagnose mode) to the failure before continuing.

### 2.7 Execute Coverage Plan (if coverage gate is failing)

**Only run if** a Coverage Plan was built in § 1.4.2 (in `references/pr-fix-all/gathering.md`).

For each file in the Coverage Plan, dispatch the **`coverage-test-writer`** agent in parallel (one per file) with:

```
Task: Close coverage gap for <file>

Context:
- File: <path>
- Uncovered new lines: <line ranges from the Coverage Plan>
- Current coverage: <actual>% (the percentage read in the Coverage Plan)
- Required threshold: <threshold>% (the CI-configured gate read in the Coverage Plan)

The agent will write minimum tests for those uncovered lines and may refactor the source for testability (extract function, inject dependency, split unit, promote helper visibility) when the refactor unlocks coverage without changing observable behavior. The agent's own constraints apply — no behavior changes, blast-radius cap on refactors.
```

**Verification loop** — after writing all planned tests:

```bash
# Run tests and capture coverage
# TypeScript: npx jest --coverage --coverageReporters=text-summary
# Python: pytest --cov=<module> --cov-report=term-missing
# Go: go test ./... -coverprofile=coverage.out && go tool cover -func=coverage.out
# Swift: xcodebuild test ... (check coverage report)
```

Compare the resulting percentage against the threshold recorded in the Coverage Plan. After pushing, confirm the CI coverage check itself flipped green:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks $PR_NUM --json name,bucket --jq '.[] | select(.name | test("cov"; "i"))'
```

If the coverage check is still failing after the first round of tests:
1. Re-run the coverage tool to see the remaining uncovered lines
2. Write additional targeted tests for those lines
3. Repeat until the check passes — no size limit. Auto-write coverage tests to whatever extent is needed to close the gap.

**Coverage tests and supporting refactors are auto-written.** Do NOT ask the user before writing tests OR refactoring source for testability when the Coverage Plan needs it. Dispatch coverage-test-writer per file and let it run. The agent's own boundaries (no behavior changes, refactor blast-radius cap, no test renaming) are the only checks — gap size is not a stopping condition.

## Phase 3: Commit and Report

### 3.1 Single Consolidated Commit

```bash
git add <all-changed-files>
git commit -m "fix: resolve PR review comments and CI/deploy failures"
```

### 3.2 Push

Ask user: "Push changes?" If yes: `git push`

### 3.3 Post Summary Comment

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
| 9 | @bob | Feature-flag the new rollout path | ⏭️ Deferred → LIN-XXX (product decision) |

**Commit:** `<sha>`
**Branch:** `<branch>`

Root-cause diagnoses and fix reasoning recorded in thinking-graph.
EOF
)"
```

Steps 3.4-3.6 — resolving every thread you addressed, dismissing bot CHANGES_REQUESTED reviews via the REST endpoint, filing Linear issues for allowed deferrals, and the final merge-gate verification: read `${CLAUDE_PLUGIN_ROOT}/references/pr-fix-all/closeout.md`.

### 3.7 Record Learnings in Thinking-Graph

Use `learn` tool to persist patterns found during the fix cycle:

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
