---
name: babysit-prs
description: Use when you want every open PR in the repo kept merge-ready autonomously — auto-rebases stale branches onto main, triages bot comments, resolves conflicts where intent is clear, fixes CI failures, and closes SonarQube quality gate gaps (including coverage gaps via the coverage-test-writer agent, which may refactor source for testability). Runs without prompting the user. Pair with /loop for continuous monitoring.
---

# Babysit PRs

Autonomously keep every open PR in the repo merge-ready. No user prompts. Run one full sweep per invocation; pair with `/loop` for continuous monitoring.

## Arguments

- **None (default)**: sweep all open PRs in the current repo. This is the normal mode.
- **PR number(s)** (optional override): `123` or `123 456` to restrict the sweep to specific PRs.
- **`open`** (explicit, same as default): all open PRs.

## Mode of Operation

**Autonomous.** This skill does not ask the user. Every step has a defined auto-action or auto-skip. If a step exceeds its scope, the PR is marked `blocked` with a structured reason and the sweep continues — the user reads the final report.

## Sweep Plan

```bash
# Step 0: Enumerate open PRs
gh pr list --state open --json number,headRefName,baseRefName,mergeable,mergeStateStatus,reviewDecision \
  --jq '.[] | .number'
```

For **each** open PR, run steps 1-5 below. Process PRs sequentially within the sweep (one at a time) so commits to the same branch don't conflict. Across the loop, the sweep itself is one iteration.

---

### 1. Refresh Branch — Auto-Rebase onto main

Before doing anything else, get the PR branch up to date with `main`. Stale branches cause confusing CI failures and unresolvable conflicts later.

```bash
gh pr checkout <number>

# Detect VCS
if [ -d .jj ]; then
  jj git fetch
  jj rebase -d main@origin
  # If conflicts surface, see Step 3 — jj leaves them as data and the branch stays usable
  jj git push --allow-new
else
  git fetch origin main:main
  git rebase origin/main
  # If git rebase pauses on conflicts, see Step 3
  git push --force-with-lease
fi
```

**Auto-action rules:**
- Branch already on top of `origin/main` (no rebase needed): continue silently.
- Rebase succeeds cleanly: push and continue.
- Rebase produces conflicts: drop to Step 3 with the rebase context.
- Push rejected (someone else updated remote): `git fetch && git rebase origin/<branch>` once, retry push. If still rejected, mark PR `blocked: remote diverged` and continue to next PR.

### 2. Triage Comments

```bash
gh api repos/{owner}/{repo}/pulls/<number>/comments
gh api repos/{owner}/{repo}/issues/<number>/comments
```

Auto-action per comment:
- **Bot comment with concrete actionable suggestion** (CodeRabbit, Bugbot, Dependabot, SonarCloud): apply the fix if it's `<20` lines and stays in files already touched by this PR. Commit per fix: `fix(review): <bot> - <one-line summary>`. Reply with `Fixed in <SHA>`.
- **Bot comment that's informational only** (suggestion the bot itself marks low-priority, "consider X" without rationale): react with 👀 and skip.
- **Human comment requesting a change**: apply the fix if it's `<20` lines and stays in this PR's files. Commit + reply with `Fixed in <SHA>`.
- **Human comment marked "blocking" / "request changes"** that needs more than 20 lines, a design decision, or touches files outside the PR scope: leave the comment unresolved and mark PR `blocked: <reason>` in the final report. Do NOT reply asking for clarification.
- **Comment already addressed by a later commit**: reply with the SHA. Mark resolved.

### 3. Resolve Merge Conflicts

If Step 1's rebase produced conflicts, OR `gh pr view --json mergeable` reports `CONFLICTING`:

**Auto-resolve rules** (apply ALL that apply, in order):
1. **Both sides identical**: take either.
2. **One side is purely formatting, other is logic**: take the logic side, then re-apply formatting via the project's formatter.
3. **Import/lock-file conflicts** (`package-lock.json`, `Cargo.lock`, `Package.resolved`, `*.lock`): delete the file, re-run the package manager (`npm install`, `cargo build`, `swift package resolve`), commit the regenerated file.
4. **Generated files** (`*.generated.{ts,go,swift}`, `dist/`, `build/`): delete and regenerate.
5. **One side is from this PR's branch, other is a trivial whitespace/comment change on main**: take this PR's side.
6. **Conflict markers in a comment or docstring only**: merge text manually preserving both intentions.

**If none of the rules apply** (real semantic conflict): mark PR `blocked: semantic merge conflict in <file>` and continue to the next PR. Do NOT guess.

After resolution (jj): `jj squash` then `jj git push`. After resolution (git): `git add <files> && git rebase --continue && git push --force-with-lease`.

### 4. Fix CI

```bash
gh pr checks <number> --json name,state,conclusion
```

For each FAILING check:
1. `gh run view <run-id> --log-failed | tail -200`
2. Diagnose root cause from the tail of the log.
3. Apply a **scoped fix** (≤20 lines, files already in this PR's diff).
4. Commit: `fix(ci): <one-line root cause>`. Push.
5. Wait for re-run, re-check.

**Auto-skip rules:**
- Fix requires >20 lines OR touches files outside this PR: mark PR `blocked: CI fix out of scope (<check name>)` and continue.
- Same check failed twice with the same error after two fix attempts: mark `blocked: CI flaky or root cause not found` and continue.
- Check is a `pending`/`queued` status: skip this PR for now; the next loop iteration will retry.

### 4.5 SonarQube Quality Gate

Detect SonarQube usage:
```bash
test -f sonar-project.properties && SONAR=yes
NO_COLOR=1 gh pr checks <number> --json name \
  --jq '[.[] | select(.name | test("sonar|SonarQube|SonarCloud"; "i"))] | length' \
  | grep -qv '^0$' && SONAR=yes
```

If `SONAR` unset, skip this step.

**Check the gate:**
```
mcp__sonarqube__get_project_quality_gate_status({ pullRequestKey: <number> })
```

For each failing condition:

**Issue-based** (`new_blocker_violations`, `new_critical_violations`, `new_vulnerabilities`, `reliability_rating`, `security_rating`):
1. Fetch BLOCKER + CRITICAL issues:
   ```bash
   sonar list issues -p "$SONAR_KEY" --pr <number> --severity BLOCKER,CRITICAL --statuses OPEN --format json
   ```
2. Dispatch the **`sonarqube-issue-fixer`** agent in parallel — one invocation per issue, passing `(rule-key, file, line)`. Agents return PASS or `STOPPED: needs human`.
3. Commit successful fixes: `fix(sonar): resolve quality gate blockers`. Push.
4. For each `STOPPED` agent result: add the rule + file to the PR's `blocked` reasons. Do NOT prompt.

**Coverage-based** (`new_coverage`, `new_line_coverage`, `new_branch_coverage`):
1. Compute uncovered new lines per file:
   ```
   mcp__sonarqube__search_files_by_coverage({ pullRequest: <number>, maxCoverage: <errorThreshold - 1> })
   mcp__sonarqube__get_file_coverage_details({ key: "<projectKey>:<filePath>", pullRequest: <number> })
   ```
2. **Auto-write tests and refactor for testability where needed.** Dispatch the **`coverage-test-writer`** agent in parallel — one per file, passing `(file, uncovered line ranges, current coverage %, threshold)`. The agent is allowed to refactor source code when doing so makes coverage easier (extract function, split a long method, inject a dependency for testing). No size gate. No user prompt.
3. Commit: `test(sonar): close coverage gap on new code` (or `refactor: extract <unit> to enable test coverage` if refactor was needed). Push.
4. Re-check the gate. If still failing, dispatch a second round for the remaining gap.
5. After two rounds, if the gate still fails: mark PR `blocked: coverage gap remains after auto-write + refactor` and list the files.

**Other** (`new_duplicated_lines_density`, `open_issues`): record in the report; do not auto-fix.

### 5. Mark Merge-Ready or Blocked

PR is **merge-ready** when ALL true:
- No unresolved bot/human comments needing action
- `mergeable: MERGEABLE`
- All CI checks passing
- SonarQube quality gate passing (if used)
- Review approved (if branch protection requires it)

If merge-ready, leave it alone — do NOT auto-merge (out of scope; user merges when they're ready).

If blocked: record the structured reason for the final report.

---

## Final Report (per sweep)

```
Babysit sweep complete — N open PRs processed

✅ Merge-ready: M
   #101  feat: add export endpoint (auto-rebased, 2 bot comments fixed)
   #103  fix: handle null user (CI fixed, coverage 91.2%)

🔧 Updated, not yet ready: K
   #105  refactor: split auth module (3 CI checks still running)

🚫 Blocked: B
   #108  semantic merge conflict in src/api/handler.ts:42
   #110  CI fix out of scope (build/integration)
   #112  coverage gap remains after auto-write + refactor (src/services/worker.ts)
```

## Using with /loop

For continuous autonomous monitoring:
```
/loop 15m /premium-core:babysit
```

The loop fires the skill every 15 minutes. Each invocation does one full sweep over all open PRs. Blocked PRs stay in the report until a human resolves the blocker — the sweep won't retry blocked work until the underlying state changes (e.g., new push, new comment).

For faster cadence on a small number of PRs:
```
/loop 5m /premium-core:babysit 123 456
```

## Non-Negotiable Auto-Actions (no user prompts)

These all run without confirmation:
- Rebase onto main
- Force-push with `--force-with-lease` after rebase or conflict resolution
- Apply fixes from bot comments (within scope rules)
- Resolve conflicts matching the auto-resolve rules
- Write coverage tests via the coverage-test-writer agent (any size)
- Refactor source for testability when it unlocks coverage (extract function, split long method, inject dependency)
- Fix SonarQube BLOCKER/CRITICAL issues via the sonarqube-issue-fixer agent (within agent's ≤20 line rule)

## Hard Boundaries (auto-skip, mark blocked, continue)

- Semantic merge conflicts that don't match auto-resolve rules
- CI fixes that need >20 lines or files outside the PR's diff
- SonarQube fixes that the agent returns as `STOPPED`
- Coverage gaps where even refactoring won't make the code testable (e.g., requires external service mocks the project doesn't have)
- Comments requesting architectural changes or design discussions

For all of these: record the blocker in the report and move to the next PR. The user reviews the blocked list at their cadence.
