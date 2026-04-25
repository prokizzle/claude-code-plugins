---
name: babysit-prs
description: Use when a PR needs continuous attention to reach merge-ready state — triages comments, resolves merge conflicts, fixes CI failures in a loop. Use with /loop for continuous monitoring.
---

# Babysit PRs

Keep one or more PRs merge-ready by triaging comments, resolving conflicts, and fixing CI in a loop.

## Arguments

- **PR number(s)**: One or more PR numbers, or `open` for all open PRs
  - Single: `123`
  - Multiple: `123 456`
  - All open: `open`

## The Loop

For each PR, repeat until merge-ready:

### 1. Check PR Status

```bash
gh pr view <number> --json state,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup
```

If already merged or closed, skip.

### 2. Triage Comments

Review **every** comment and review comment (including bots — CodeRabbit, Bugbot, Dependabot):

- **Agree**: Fix it. Focused commit addressing just that comment.
- **Disagree or unsure**: Reply explaining reasoning, or ask the user. Do NOT silently ignore.
- **Already addressed**: Reply confirming with commit SHA.

```bash
gh api repos/{owner}/{repo}/pulls/<number>/comments
```

### 3. Resolve Merge Conflicts

```bash
gh pr view <number> --json mergeable
```

If conflicts exist:

**jj** (preferred if `.jj/` exists):
```bash
jj git fetch
jj rebase -d main@origin
# Edit files to resolve — conflicts are data, not broken state
jj squash
jj git push
```

**git** (fallback):
```bash
git fetch origin
git rebase origin/main
# Resolve, then: git add <files> && git rebase --continue
git push
```

**Rule**: Only resolve conflicts where intent is clearly the same on both sides. If the conflict involves a design decision, stop and ask.

### 4. Fix CI

```bash
gh pr checks <number> --json name,state,conclusion
```

For each failing check:

1. Read failure log: `gh run view <run-id> --log-failed`
2. Diagnose root cause
3. **Small, scoped fix** — do not refactor unrelated code
4. Commit: `fix(ci): <what broke>`
5. Push and re-check

**Rule**: If a CI fix requires >20 lines or touches code you didn't write, stop and ask.

### 5. Verify Merge-Readiness

PR is merge-ready when ALL true:
- No unresolved comments
- No merge conflicts
- All CI checks passing
- Review approved (if required)

Report:
```
PR #123: merge-ready
  Comments: 3/3 addressed
  Conflicts: none
  CI: 5/5 passing
  Review: approved
```

## Using with /loop

```
/loop 5m /premium-core:babysit-prs 123
```

Checks every 5 minutes, fixes issues as they arise.

## Boundaries

**DO fix**: typos, style issues, simple logic bugs, lint/type-check failures, clear merge conflicts.

**DO NOT fix** (ask user): architectural disagreements, design-decision conflicts, >20 line CI fixes, feature scope changes, security changes.
