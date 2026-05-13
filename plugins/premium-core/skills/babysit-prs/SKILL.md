---
name: babysit-prs
description: Use when a PR needs continuous attention to reach merge-ready state — triages comments, resolves merge conflicts, fixes CI failures, and checks SonarQube quality gate in a loop. Use with /loop for continuous monitoring.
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

### 4.5 Check SonarQube Quality Gate

**Only run if SonarQube is in use** — detect via either condition:

```bash
# Condition A: project has sonar-project.properties
test -f sonar-project.properties && echo "SonarQube detected"

# Condition B: a SonarQube check run exists on this PR
NO_COLOR=1 gh pr checks <number> --json name \
  --jq '[.[] | select(.name | test("sonar|SonarQube|SonarCloud"; "i"))] | length'
```

If neither condition is true, skip this step.

**Check the quality gate status** (MCP preferred, CLI fallback):

```
# MCP (preferred)
mcp__sonarqube__get_project_quality_gate_status({ pullRequestKey: <number> })

# CLI fallback (requires sonar-project.properties with projectKey)
SONAR_KEY=$(grep '^sonar.projectKey=' sonar-project.properties | cut -d= -f2)
sonar quality-gate -p "$SONAR_KEY" --pr <number>
```

Inspect the `conditions` array in the response. Categorize failing conditions:

- **Issue-based** (`new_blocker_violations`, `new_critical_violations`, `new_vulnerabilities`, `reliability_rating`, `security_rating`) → fix issues below
- **Coverage-based** (`new_coverage`, `new_line_coverage`, `new_branch_coverage`) → build Coverage Plan below
- **Other** (`new_duplicated_lines_density`, `open_issues`) → report only; do not auto-fix

If the gate **passes on all conditions**: note it in the merge-readiness report and continue.

**If issue-based conditions fail** — fetch BLOCKER and CRITICAL issues only:

```bash
sonar list issues -p "$SONAR_KEY" --pr <number> \
  --severity BLOCKER,CRITICAL --statuses OPEN
```

For each BLOCKER/CRITICAL issue:
1. Invoke the **`sonar-fix-issue`** skill: `sonar-fix-issue <rule-key> <file>:<line>`
2. The skill looks up the rule and applies a minimal, behaviour-preserving fix
3. **Rule**: If the fix requires >20 lines or a design change, stop and ask the user

After fixes: commit with `fix(sonar): resolve quality gate blockers`, push, and re-check the quality gate.

**If coverage-based conditions fail** — build a Coverage Plan and ask before writing tests:

```
# Calculate the gap
gap = errorThreshold - actualValue
# e.g. threshold=85%, actual=71.2% → gap=13.8pp

# Find uncovered files in new code
mcp__sonarqube__search_files_by_coverage({
  pullRequest: <number>,
  maxCoverage: <errorThreshold - 1>
})

# Get uncovered line ranges per file
mcp__sonarqube__get_file_coverage_details({
  key: "<projectKey>:<filePath>",
  pullRequest: <number>
})
```

Present the Coverage Plan to the user:

```
⚠️ SonarQube coverage gate failing for PR #<number>
   New code coverage: 71.2% (need 85%) — gap: 13.8pp

Coverage Plan:
  src/api/handler.ts     — uncovered new lines: 45-52, 67, 89-93  (~3 tests)
  src/services/worker.ts — uncovered new lines: 112-134            (~2 tests)

Shall I write targeted tests to close this gap? (yes/no)
```

**Rule for babysit-prs**: Do NOT auto-write coverage tests. Always present the plan and ask. Test-writing touches files the user owns and may affect assertions in ways the loop shouldn't decide alone. If the user says yes, invoke `/premium-core:pr-fix-all` (which has the full subagent-driven coverage execution in Phase 2.7) rather than writing tests inline.

### 5. Verify Merge-Readiness

PR is merge-ready when ALL true:
- No unresolved comments
- No merge conflicts
- All CI checks passing
- Review approved (if required)
- SonarQube quality gate passing (if SonarQube is in use)

Report:
```
PR #123: merge-ready
  Comments: 3/3 addressed
  Conflicts: none
  CI: 5/5 passing
  SonarQube issues: ✅ no blockers/criticals
  SonarQube coverage: ✅ 87.2% on new code (threshold: 85%)
  Review: approved
```

If coverage gate is failing and user has not approved a fix plan yet:
```
PR #123: blocked — SonarQube coverage gate failing
  New code coverage: 71.2% (need 85%)
  Coverage plan ready — awaiting user approval to write tests
```

## Using with /loop

```
/loop 5m /premium-core:babysit-prs 123
```

Checks every 5 minutes, fixes issues as they arise.

## Boundaries

**DO fix**: typos, style issues, simple logic bugs, lint/type-check failures, clear merge conflicts.

**DO NOT fix** (ask user): architectural disagreements, design-decision conflicts, >20 line CI fixes, feature scope changes, security changes.
