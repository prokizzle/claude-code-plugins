---
name: babysit-prs
description: Use when you want every open PR in the repo kept merge-ready autonomously — auto-rebases stale branches onto main, triages bot comments, resolves conflicts where intent is clear, fixes CI failures at the root cause (including large refactors via subagent-driven-development when the fix requires it, not deferred to backlog), and closes SonarQube quality gate gaps (including coverage gaps via the coverage-test-writer agent, which may refactor source for testability). Runs without prompting the user. Pair with /loop for continuous monitoring.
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
- Rebase succeeds cleanly: push, then await bot re-review (see Step 1.5), then continue.
- Rebase produces conflicts: drop to Step 3 with the rebase context.
- Push rejected (someone else updated remote): `git fetch && git rebase origin/<branch>` once, retry push. If still rejected, mark PR `blocked: remote diverged` and continue to next PR.

### 1.5 Await Bot Re-review (after rebase push)

After a rebase push, bots like CodeRabbit re-review the updated branch. Watch for new comments before triaging to avoid acting on stale findings:

```bash
# Wait up to 5 minutes for new bot comments to arrive; exits immediately on detection
npx agent-reviews --pr <number> --watch --bots-only --interval 30 --timeout 300
```

**Auto-action rules:**
- Bot comments detected → proceed to Step 2 immediately (don't wait for full timeout).
- Timeout with no new comments → proceed to Step 2 (triage existing comments).
- Branch had no rebase (was already up to date in Step 1) → skip this step; bots haven't been triggered by a new push.

### 2. Triage Comments

```bash
# Unanswered bot comments — highest priority, need a reply+fix
npx agent-reviews --pr <number> --bots-only --unanswered --expanded --json

# Unresolved human comments
npx agent-reviews --pr <number> --humans-only --unresolved --json
```

Auto-action per comment:
- **Bot comment with concrete actionable suggestion** (CodeRabbit, Bugbot, Dependabot, SonarCloud): apply the fix at the root cause, regardless of size. For small targeted fixes (typo, missing null check, lint), commit per fix: `fix(review): <bot> - <one-line summary>`. For fixes that require a refactor (extract function, split unit, eliminate a duplicated pattern, thread a dependency), follow § 4.6 — dispatch `superpowers:subagent-driven-development` and commit as `refactor: <what>` plus a `fix:` for the specific symptom. Reply and resolve:
  ```bash
  npx agent-reviews --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  # or: --reply <COMMENT_ID> "Refactored in <SHA>" --resolve
  ```
  Do NOT defer because the fix grew larger than the literal suggestion.
- **Bot comment that's informational only** (suggestion the bot itself marks low-priority, "consider X" without rationale): skip (no reply needed).
- **Human comment requesting a change**: apply the fix at the root cause, regardless of size. Files outside the PR's original diff are in scope when the root cause lives there — touch them. Commit + reply:
  ```bash
  npx agent-reviews --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  ```
- **Human comment requiring a product or design decision** (e.g., "which behavior do you want here?", "should this be feature-flagged?"): leave unresolved and mark PR `blocked: needs product decision — <one-line>`. Do NOT guess and do NOT reply asking for clarification.
- **Comment already addressed by a later commit**: reply with the SHA and resolve:
  ```bash
  npx agent-reviews --pr <number> --reply <COMMENT_ID> "Already addressed in <SHA>" --resolve
  ```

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
gh pr checks <number> --json name,state,bucket
```

For each FAILING check:
1. `gh run view <run-id> --log-failed | tail -200`
2. Diagnose root cause from the tail of the log.
3. Apply a **root-cause fix**, regardless of size. For small fixes (typo, missing import, wrong type), commit `fix(ci): <one-line root cause>`. For fixes that require restructuring (extract a unit so it's actually testable, untangle a circular import, fix a shared abstraction whose contract was wrong), follow § 4.6 — dispatch `superpowers:subagent-driven-development`, ensure behavior-preservation tests cover the change, then commit as `refactor: <what>` plus a separate `fix(ci):` for the symptom.
4. Files outside the PR's original diff are in scope when the root cause lives there. Touch them. The original PR was about a feature; CI is failing because of a structural problem the feature exposed — the fix belongs in this PR, not in a backlog ticket.
5. Push.
6. Wait for re-run, re-check.

**Auto-skip rules:**
- Same check failed twice with the same error after two fix attempts: mark `blocked: CI flaky or root cause not found` and continue.
- Check is a `pending`/`queued` status: skip this PR for now; the next loop iteration will retry.
- Fix requires a product or design decision (e.g., which behavior is correct?): mark `blocked: needs product decision — <one-line>` and continue.
- External blocker (missing credentials, third-party outage, dependency on an unreleased upstream version): mark `blocked: external — <one-line>` and continue.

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
2. Dispatch the **`sonarqube-issue-fixer`** agent in parallel — one invocation per issue, passing `(rule-key, file, line)`. Agents return PASS or a `STOPPED: <reason>` payload with the rule's proposed approach.
3. Commit successful fixes: `fix(sonar): resolve quality gate blockers`. Push.
4. For each `STOPPED` agent result:
   - **Scope STOPPED** (`>20 line fix`, `multi-file`, `requires restructuring`): escalate to § 4.6 — dispatch `superpowers:subagent-driven-development` with the rule, the file, the agent's proposed approach, and a behavior-preservation contract. Land the refactor as `refactor: <rule key> — <what changed>`. Do NOT mark blocked.
   - **Design/product STOPPED** (the agent flagged that the rule's fix is itself a code-review judgment call): mark PR `blocked: SonarQube rule <key> needs human judgment — <reason>` and continue.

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

### 4.6 Escalate to Refactor (no scope-based deferral)

When Step 2, Step 4, or Step 4.5 hits a fix that's larger than a one-spot edit — extract a unit, split a class, untangle a duplicated pattern, thread a dependency through several call sites — **do the refactor in this PR**. Do not mark `blocked: out of scope` and do not file a Linear issue to "come back to it later." Deferred refactors accumulate as tech debt that rarely gets paid down, which is precisely what this skill exists to prevent.

Escalation procedure (autonomous, no user prompt):

1. **Capture the root cause** as a `decision` node in the thinking-graph via the `think` tool, with `addresses` edges to the comment/CI failure/SonarQube finding that triggered it.
2. **Dispatch `superpowers:subagent-driven-development`** with:
   - The root-cause diagnosis
   - The target shape of the code after the refactor
   - The files in scope (the original PR diff plus any files the root cause touches)
   - The behavior-preservation contract — which tests must keep passing, plus a directive to write characterization tests first if existing coverage is thin
3. **Run the full affected test suite** before committing. If any test that previously passed now fails, abandon the refactor branch and mark PR `blocked: refactor broke <test>` so the human can review.
4. **Commit structure**: refactor and symptom-level fix as separate commits.
   - `refactor: <what changed at the structural level>`
   - `fix(<source>): <original symptom>`
   Reviewers can read each as an independent unit and revert one without the other.
5. **Update the PR description** with a "Scope expanded" note: what was originally asked, what was actually done, and the root-cause justification. The PR title stays as-is unless the refactor genuinely supersedes the original intent.
6. **Flag the PR** in the final report under `🛠️ Refactored (scope expanded)` so the human can audit.

**Refactors are auto-actions.** They do not need user confirmation. The safety net is: behavior-preservation tests pass, the refactor and fix are separate commits, and the final report flags the PR for human review.

### 4.7 Dismiss CodeRabbit Change Request (if blocking)

After resolving threads in Step 2, check whether CodeRabbit placed a review-level `CHANGES_REQUESTED` vote on the PR. This is distinct from individual comment threads — it's a blocking review state that prevents merge even when every thread is resolved.

```bash
OWNER_REPO=$(gh repo view --json nameWithOwner --jq '.nameWithOwner')
REVIEW_ID=$(NO_COLOR=1 gh pr view <number> --json reviews \
  --jq '[.reviews[] | select(.author.login | test("coderabbit"; "i")) | select(.state == "CHANGES_REQUESTED")] | last | .id // empty')

if [ -n "$REVIEW_ID" ]; then
  gh api -X PUT "repos/$OWNER_REPO/pulls/<number>/reviews/$REVIEW_ID/dismissals" \
    -f message="All review comments addressed"
fi
```

**Auto-action rules:**
- No `CHANGES_REQUESTED` review found: skip silently.
- Review found + dismissed: continue to Step 5.
- If CodeRabbit MCP available: `mcp__coderabbitai__resolve_conversation` can also be used per-thread, but the review-level dismissal still requires the GitHub API call above.

---

### 5. Mark Merge-Ready, Refactored, or Blocked

Before marking merge-ready, run the final gate — do not assume triage was complete:

```bash
# Must return [] (empty array) to proceed
npx agent-reviews --pr <number> --unresolved --json
```

If any unresolved comments remain, loop back to Step 2 for those specific comments.

PR is **merge-ready** when ALL true:
- `npx agent-reviews --pr <number> --unresolved --json` returns `[]` (verified)
- No CodeRabbit `CHANGES_REQUESTED` review remaining (dismissed in Step 4.7 if present)
- `mergeable: MERGEABLE`
- All CI checks passing
- SonarQube quality gate passing (if used)
- Review approved (if branch protection requires it)

If merge-ready, leave it alone — do NOT auto-merge (out of scope; user merges when they're ready).

PR is **refactored (scope expanded)** when this sweep landed a refactor via § 4.6. The PR may also be merge-ready — the refactor flag is additive and exists so the human can audit the autonomous structural change.

If blocked: record the structured reason for the final report. Blockers are now narrow — see "Hard Boundaries" below.

---

## Final Report (per sweep)

```
Babysit sweep complete — N open PRs processed

✅ Merge-ready: M
   #101  feat: add export endpoint (auto-rebased, 2 bot comments fixed)
   #103  fix: handle null user (CI fixed, coverage 91.2%)

🛠️ Refactored (scope expanded — review the structural change): R
   #104  fix: auth bug → expanded to split AuthService into AuthService + TokenStore (root cause)
         Commits: refactor: extract TokenStore (a1b2c3d) + fix: invalidate tokens on logout (e4f5g6h)
         Behavior-preservation: 47 existing tests pass + 3 new characterization tests added
   #107  CI failing → expanded to untangle circular import between core/ and utils/
         Commits: refactor: move shared types to types/ (h7i8j9k) + fix(ci): build now passes (l0m1n2o)

🔧 Updated, not yet ready: K
   #105  refactor: split auth module (3 CI checks still running)

🚫 Blocked: B
   #108  semantic merge conflict in src/api/handler.ts:42 (intent unclear, needs human)
   #110  needs product decision: feature flag rollout strategy
   #112  external blocker: STRIPE_TEST_KEY missing in CI secrets
```

PRs in `🛠️ Refactored` are also typically `✅ Merge-ready`, but they appear here so the human can audit the structural change before approving the merge. The refactor flag persists in the report until a human acknowledges it (by approving, merging, or commenting on the PR).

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
- Apply fixes from bot comments at the root cause, **regardless of size**
- Resolve conflicts matching the auto-resolve rules
- Write coverage tests via the coverage-test-writer agent (any size)
- Refactor source for testability when it unlocks coverage (extract function, split long method, inject dependency)
- Fix SonarQube BLOCKER/CRITICAL issues via the sonarqube-issue-fixer agent
- **Escalate to a larger refactor via `superpowers:subagent-driven-development`** (§ 4.6) when a fix's root cause requires extracting a unit, splitting a class, eliminating a duplicated pattern, threading a dependency, or touching files outside the PR's original diff. Behavior-preservation tests are mandatory; the refactor and the symptom-level fix go in separate commits; the PR appears in the report's `🛠️ Refactored` bucket for human audit.

## Hard Boundaries (auto-skip, mark blocked, continue)

Blockers are narrow and require **human judgment**, not just larger scope:

- **Semantic merge conflicts** that don't match auto-resolve rules — intent is unclear
- **Product or design decisions** — "which behavior do you want?", "should this be feature-flagged?", "is this the right UX?"
- **External blockers** — missing credentials, third-party API outages, dependencies on an unreleased upstream version
- **Refactor broke a previously-passing test** that the autonomous agent can't diagnose — § 4.6 requires behavior preservation
- **Coverage gaps where refactor + tests still can't reach the code** (e.g., the uncovered branch requires an external service mock the project doesn't have)

Scope is **not** a blocker. "Out of scope," "files outside the PR's diff," "needs broader refactor," and "too risky" are now refactor triggers (§ 4.6), not stop conditions. Deferring those to Linear converts engineering judgment into permanent backlog, which is the failure mode this skill exists to prevent.

For genuine blockers (the narrow list above): record the structured reason in the report and move to the next PR. The user reviews the blocked list at their cadence.
