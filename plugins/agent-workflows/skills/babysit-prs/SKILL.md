---
name: babysit-prs
description: Use when you want every open PR in the repo kept merge-ready autonomously — auto-rebases stale branches onto their base branch, triages bot comments, resolves conflicts where intent is clear, fixes CI failures at the root cause (including large refactors via subagent-driven-development when the fix requires it, not deferred to backlog), and enables GitHub auto-merge once the PR is green. Also reports — without fixing — a red default branch, since a push-run failure lands after its PR closes and is invisible to any PR-keyed check. Runs without prompting the user. For one specific PR with an interactive confirmation step, use pr-fix-all instead. Pair with /loop for continuous monitoring.
---

# Babysit PRs

Autonomously keep every open PR in the repo merge-ready. No user prompts. Run one full sweep per invocation; pair with `/loop` for continuous monitoring.

## Arguments

- **None (default)**: sweep all open PRs in the current repo. This is the normal mode.
- **PR number(s)** (optional override): `123` or `123 456` to restrict the sweep to specific PRs.
- **`open`** (explicit, same as default): all open PRs.

## Mode of Operation

**Autonomous.** This skill does not ask the user. Every step has a defined auto-action or auto-skip. If a step exceeds its scope, the PR is marked `blocked` with a structured reason and the sweep continues — the user reads the final report.

## Cost Discipline

A sweep runs in the caller's session, so every tool result is re-read on every later turn of that
session. Waiting for CI *inside* a sweep is therefore the most expensive thing this skill can do:
the wait itself produces no output, but each poll turn re-reads the whole accumulated session, and
an idle gap past the prompt-cache TTL re-caches the entire context at write rates. A sweep that
polls a check to completion can cost more tokens than the fix it was waiting on.

**Four rules, all hard:**

1. **Never wait for CI inside a sweep.** No `--watch` flags, no `sleep`, no "poll until green", no
   re-running `gh pr checks` on a PR already seen this sweep. Push, record the fingerprint, move to
   the next PR. The sweep ends; the next one sees the new state. `/loop` is the wait.
2. **Never read a raw CI log in this session.** Logs are the largest single payload in the sweep and
   the main thread only needs the diagnosis. Dispatch the read to a subagent (§ 4.1) and keep its
   answer to a short diagnosis. No subagents in your agent: use the file-based fallback in
   `references/ci-log-triage.md`.
3. **Every dispatched subagent gets an explicit cheap model.** Log triage, status summarising, and
   coverage-test writing are Haiku or Sonnet work — pass `model` on the Agent call. Reserve the
   caller's model for the refactor escalation in § 4.6, where reasoning depth actually pays. `haiku` and
   `sonnet` are Claude Code model names; in another agent, pick its cheap and mid-tier models.
4. **Ask `gh` for named fields, never bare output.** Every call in this skill already lists its
   `--json` fields; keep it that way and do not widen them "just in case".

**One sweep, one pass per PR.** A PR is visited once. If it is not resolvable this sweep, it carries
its state into the next one — which is exactly what the Step 0.5 fingerprint gate is for.

## Sweep Plan

> **Reading JSON from `gh`:** every `gh` call below that emits JSON is prefixed with
> `NO_COLOR=1 CLICOLOR_FORCE=0`. Both are required — see
> `references/gh-json-output.md`. Without the second, a shell that
> exports `CLICOLOR_FORCE=1` returns ANSI-wrapped JSON and every parse below fails.

```bash
# Step 0: Enumerate open PRs AND fingerprint them in one call.
# Every field here comes free with the same request — fetching them now is what makes Step 0.5
# able to skip work without paying for a per-PR probe.
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --state open --limit 100 \
  --json number,headRefName,baseRefName,headRefOid,isDraft,mergeable,mergeStateStatus,reviewDecision,autoMergeRequest,statusCheckRollup \
  --jq '.[] | {
      n: .number,
      branch: .headRefName,
      base: .baseRefName,
      sha: .headRefOid,
      draft: .isDraft,
      mergeable: .mergeable,
      review: .reviewDecision,
      armed: (.autoMergeRequest != null),
      checks: {
        failed:  [.statusCheckRollup[]? | select((.conclusion // .state) as $c | $c == "FAILURE" or $c == "TIMED_OUT" or $c == "CANCELLED" or $c == "ERROR")] | length,
        pending: [.statusCheckRollup[]? | select((.conclusion // .state) == null or .status == "IN_PROGRESS" or .status == "QUEUED" or (.state // "") == "PENDING")] | length,
        total:   (.statusCheckRollup | length)
      }
    }'
```

### 0.2 Default-Branch Health — the sweep's one blind spot

Every other step is keyed on an open PR, so none of them can see a workflow that fails on a **push to
the default branch** after its PR closes. Run this **every sweep, before the PR loop, and even when
there are no open PRs.** The skip gate below never skips it.

Read `references/default-branch-health.md` and run its script: it resolves the default branch's head
SHA and lists the latest failed push run per workflow for that commit. It also has the rules for unfinished
runs and for repos where the call fails.

Nothing returned: say nothing. Any run returned: put it in the report under `🔴 Default branch red`.
**Report only; do not fix** — the answer is usually a revert or a forward-fix PR, and that is not a sweep
decision.

### 0.5 Skip Gate — do not redo work whose inputs have not changed

Each sweep records what it saw per PR. On the next iteration, compare the fingerprint above against
the record and skip the PRs that cannot have changed. This is the difference between a loop that
costs a full pipeline per PR per iteration and one that costs a single `gh pr list` when the repo is
quiet.

State lives in `$(git rev-parse --git-dir)/babysit-state.json`, so it is per-repo, survives across sweeps
and can never be committed. `references/skip-gate.md` has the script that creates it and the script that
records an outcome.

Fingerprint for comparison — everything that, if unchanged, means every step below would reach the
same conclusion it reached last time:

```
sig = "<sha>|<base>|<draft>|<mergeable>|<review>|<armed>|<failed>/<pending>/<total>"
```

**Decision per PR** — first match wins:

| Condition | Action |
|---|---|
| `draft == true` | **SKIP.** Auto-merge cannot be armed on a draft. Report as `not ready: draft`. |
| `armed == true`, `sig` unchanged, `failed == 0`, `mergeable` is not `CONFLICTING` and `review` is not `CHANGES_REQUESTED` | **SKIP.** Auto-merge is already armed and nothing has moved; GitHub is holding it. Nothing to add. An armed PR with a failed check, a conflict or a requested change is stuck, not held: it falls through to the rows below. |
| `sig` unchanged and last outcome was `blocked` | **SKIP.** The blocker was human-judgement or external; none of its inputs moved. Re-report the same blocker without re-deriving it. |
| `sig` unchanged and last outcome was `merge-ready` | **SKIP.** Already handled; re-arming is a no-op. |
| `total == 0` | **FULL.** Zero checks is ambiguous — it means either the repo runs no CI, or CI has not been *created* yet on a just-pushed commit. Those are indistinguishable from the rollup alone, and treating the second as green would arm auto-merge before CI starts. Investigate rather than assume. |
| `sha` unchanged, `total > 0`, `failed == 0`, `pending == 0`, `mergeable` is not `CONFLICTING`, `review` is not `CHANGES_REQUESTED`, and last pass ended with zero unresolved comments | **FAST PATH.** Skip Steps 1-4 entirely. Go straight to Step 5's gate, which re-verifies cheaply and arms auto-merge. |
| anything else | **FULL.** Run Steps 1-5. |

**Record the outcome** at the end of each PR's processing, whichever path ran, with the script in
`references/skip-gate.md`. The state file is a cache, never a source of truth: lost or unreadable means
one sweep with no skips, never an error. Prune entries for PRs that are no longer open.

**Two hard rules on the gate:**
- A skip is only valid when the fingerprint is *identical*. If any component differs — including a
  check flipping from pending to green — take the FULL path. When in doubt, do the work.
- `--limit 100` is explicit because `gh pr list` defaults to 30. On a repo with more open PRs than
  the limit, the sweep would silently ignore the remainder. Raise it if the repo needs more, and say
  so in the report rather than truncating quietly.

For **each** open PR that the gate did not skip, run steps 1-5 below. Process PRs sequentially within the sweep (one at a time) so commits to the same branch don't conflict. Across the loop, the sweep itself is one iteration.

---

### 1. Refresh Branch — Auto-Rebase onto the PR's Base

Before doing anything else, get the PR branch up to date with **its own base branch**: the `base` field from Step 0. That is often the default branch, but a PR can target a release branch or another PR's branch, and rebasing it onto anything else rewrites it wrongly. Stale branches cause confusing CI failures and unresolvable conflicts later.

```bash
BRANCH="<branch>"   # this PR's `branch` and `base` from Step 0
BASE="<base>"

# Detect VCS
if jj root >/dev/null 2>&1; then
  jj git fetch
  jj bookmark track "$BRANCH" --remote=origin   # an untracked remote branch is immutable
  jj rebase -b "$BRANCH" -o "$BASE@origin"      # the bookmark follows the rebased commits
  jj new "$BRANCH"                              # work on top of the PR
  # Conflicts do not stop the rebase, but jj refuses to push them: see Step 3
  jj git push --bookmark "$BRANCH"
else
  gh pr checkout <number>
  git fetch origin "$BASE"
  git rebase "origin/$BASE"
  # If git rebase pauses on conflicts, see Step 3
  git push --force-with-lease
fi
```

**Later pushes in a jj repo.** Wherever a step below says commit and push, use `jj commit -m "..."`, then
`jj bookmark move "$BRANCH" --to @-` (bookmarks do not follow new commits), then
`jj git push --bookmark "$BRANCH"`. For a PR from a fork, the branch is not on `origin`: add the fork with
`jj git remote add <owner> <url>` and use `--remote <owner>` in the track and push commands.

**Auto-action rules:**
- Branch already on top of `origin/<base>` (no rebase needed): continue silently.
- Rebase succeeds cleanly: push, then continue per Step 1.5 (do not wait for the bots).
- Rebase produces conflicts: drop to Step 3 with the rebase context.
- Push rejected (someone else updated remote): `git fetch && git rebase origin/<branch>` once, retry push. If still rejected, mark PR `blocked: remote diverged` and continue to next PR.

### 1.5 Bot Re-review After a Rebase Push — Do Not Wait

A rebase push retriggers the review bots, and their new comments land minutes later. **Do not wait
for them.** A `--watch` here idles the session for up to five minutes and, worse, leaves the sweep's
whole context sitting in memory across that gap — see Cost Discipline above.

Instead, when Step 1 pushed a rebase:

- Triage whatever comments already exist (Step 2), then finish this PR's pass normally.
- End this PR's processing at Step 5 as `updated`, not `merge-ready`: the fingerprint changed, so
  the gate will take the FULL path next sweep and the bots' new findings get triaged then.
- Do **not** arm auto-merge on this pass. Arming before the re-review lands is how a bot's
  post-rebase `CHANGES_REQUESTED` ends up racing the merge.

Branch needed no rebase (already up to date in Step 1): no bots were triggered, so continue straight
through to Step 5 as usual.

### 2. Triage Comments

```bash
# Unresolved bot comments — highest priority, need a reply+fix.
# Use --unresolved (not --unanswered): a thread that only another bot answered must still surface.
# It hides a thread once a person (or this skill) has replied, even if it was never resolved. The Step 5
# gate asks GitHub and catches those.
npx agent-reviews@1 --pr <number> --bots-only --unresolved --expanded --json

# Unresolved human comments
npx agent-reviews@1 --pr <number> --humans-only --unresolved --json
```

Auto-action per comment:
- **Bot comment with concrete actionable suggestion** (Copilot, Sentry Seer, or any review bot configured on the repo): apply the fix at the root cause, regardless of size. For small targeted fixes (typo, missing null check, lint), commit per fix: `fix(review): <bot> - <one-line summary>`. For fixes that require a refactor (extract function, split unit, eliminate a duplicated pattern, thread a dependency), follow § 4.6 — dispatch `superpowers:subagent-driven-development` and commit as `refactor: <what>` plus a `fix:` for the specific symptom. Reply and resolve:
  ```bash
  npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  # or: --reply <COMMENT_ID> "Refactored in <SHA>" --resolve
  ```
  Do NOT defer because the fix grew larger than the literal suggestion.
- **Bot comment that's informational only** (suggestion the bot itself marks low-priority, "consider X" without rationale): no code change, but still reply and resolve — an open thread blocks the Step 5 gate whether or not it was actionable:
  ```bash
  npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Acknowledged — no change needed." --resolve
  ```
- **Human comment requesting a change**: apply the fix at the root cause, regardless of size. Files outside the PR's original diff are in scope when the root cause lives there — touch them. Commit + reply:
  ```bash
  npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  ```
- **Human comment requiring a product or design decision** (e.g., "which behavior do you want here?", "should this be feature-flagged?"): leave unresolved and mark PR `blocked: needs product decision — <one-line>`. Do NOT guess and do NOT reply asking for clarification.
- **Comment already addressed by a later commit**: reply with the SHA and resolve:
  ```bash
  npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Already addressed in <SHA>" --resolve
  ```

### 3. Resolve Merge Conflicts

If Step 1's rebase produced conflicts, OR `gh pr view --json mergeable` reports `CONFLICTING`:

Apply every auto-resolve rule that fits, in the order given in `references/conflicts.md`: identical
sides, formatting versus logic, lock files, generated files, trivial changes on the base branch, and
comment-only conflicts. The file also has the jj and git commands to finish.

**If none of the rules apply** (real semantic conflict): mark PR `blocked: semantic merge conflict in <file>` and continue to the next PR. Do NOT guess.

### 4. Fix CI

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks <number> --json name,state,bucket,link
```

For each FAILING check:
1. Get the diagnosis from a subagent — see § 4.1. Never run `gh run view --log-failed` in this
   session.
2. Work from the returned diagnosis, not from log text.
3. Apply a **root-cause fix**, regardless of size. For small fixes (typo, missing import, wrong type), commit `fix(ci): <one-line root cause>`. For fixes that require restructuring (extract a unit so it's actually testable, untangle a circular import, fix a shared abstraction whose contract was wrong), follow § 4.6 — dispatch `superpowers:subagent-driven-development`, ensure behavior-preservation tests cover the change, then commit as `refactor: <what>` plus a separate `fix(ci):` for the symptom.
4. Files outside the PR's original diff are in scope when the root cause lives there. Touch them. The original PR was about a feature; CI is failing because of a structural problem the feature exposed — the fix belongs in this PR, not in a backlog ticket.
5. Push, record the PR's outcome as `updated`, and move to the next PR. **Do not wait for the
   re-run.** The next sweep sees a new head SHA, takes the FULL path, and either finds the check
   green or diagnoses the next failure.

**Auto-skip rules:**
- Same check failed twice with the same error after two fix attempts: mark `blocked: CI flaky or root cause not found` and continue.
- Check is a `pending`/`queued` status: skip this PR for now; the next loop iteration will retry.
- Fix requires a product or design decision (e.g., which behavior is correct?): mark `blocked: needs product decision — <one-line>` and continue.
- External blocker (missing credentials, third-party outage, dependency on an unreleased upstream version): mark `blocked: external — <one-line>` and continue.

### 4.1 CI Log Triage — Always via Subagent

A failing GitHub Actions log is tens of thousands of tokens and the main thread needs perhaps twenty
lines of it. Dispatch one agent per failing check, in parallel, with `model: "haiku"` (`"sonnet"` if the
failure looks like a genuine test regression rather than a build or lint error). Use the prompt in
`references/ci-log-triage.md`, which also covers agents without subagents.

Act on the five fields it returns: `FAILURE`, `FILE`, `CAUSE`, `FIX`, `FLAKE`. If `FILE` and `CAUSE` come
back unknown, dispatch **one** retry with `model: "sonnet"`, widened to setup and dependency steps. Still
unknown: mark `blocked: CI failure not diagnosable from logs` and continue.

`FLAKE: yes` counts as one of the two attempts in the Step 4 auto-skip rules; re-running a flaky job is
not a fix.

### 4.5 Coverage Gate (if the repo enforces one)

Only applies when the repo's CI has a coverage check that failed in Step 4 (e.g. a `jest --coverage` threshold, `cargo llvm-cov`, `swift test --enable-code-coverage` gate). Read the threshold and the uncovered lines out of the failing check's log — no external service.

1. Parse the coverage report from the failing run for files below threshold and their uncovered line ranges.
2. Dispatch the **`coverage-test-writer`** agent in parallel with `model: "sonnet"` — one per file, passing `(file, uncovered line ranges, current coverage %, threshold)`. The agent is allowed to refactor source code when doing so makes coverage easier (extract function, split a long method, inject a dependency for testing). No size gate. No user prompt. If the agent is not installed, follow `references/coverage-tests.md` instead.
3. Commit: `test: close coverage gap on new code` (or `refactor: extract <unit> to enable test coverage` if refactor was needed). Push.
4. Push and end this PR's pass as `updated`. **Do not wait for the coverage check to re-run.** The
   next sweep reads the new result and, if the gap remains, dispatches the second round then.
5. After two sweeps' worth of rounds, if the check still fails: mark PR `blocked: coverage gap remains after auto-write + refactor` and list the files.

### 4.6 Escalate to Refactor (no scope-based deferral)

When Step 2, Step 4, or Step 4.5 hits a fix that's larger than a one-spot edit — extract a unit, split a class, untangle a duplicated pattern, thread a dependency through several call sites — **do the refactor in this PR**. Do not mark `blocked: out of scope` and do not file a ticket to "come back to it later." Deferred refactors accumulate as tech debt that rarely gets paid down, which is precisely what this skill exists to prevent.

Follow the six-step procedure in `references/refactor-escalation.md`: record the root cause, dispatch
`superpowers:subagent-driven-development` with a behavior-preservation contract, run the full affected
test suite, commit the refactor and the fix separately, add a "Scope expanded" note to the PR
description, and flag the PR in the report. It also says what to do when the superpowers skills or
thinking-graph are not installed.

If a previously passing test now fails, abandon the refactor branch and mark the PR
`blocked: refactor broke <test>`.

**Refactors are auto-actions.** They do not need user confirmation. The safety net is: behavior-preservation tests pass, the refactor and fix are separate commits, and the final report flags the PR for human review.

### 4.7 Dismiss Bot Change Request (if blocking)

After resolving threads in Step 2, clear any review-level `CHANGES_REQUESTED` vote left by a
**bot** — it blocks merge even when every thread is resolved, so Step 5 would otherwise arm
auto-merge on a PR GitHub will refuse to merge.

Follow `references/bot-review-dismissal.md` (use `<number>` as
`$PR_NUM`). Human `CHANGES_REQUESTED` reviews are never dismissed — those are handled in Step 2.

No matching bot review: skip silently and continue to Step 5.

---

### 5. Enable Auto-Merge, or Mark Refactored / Blocked

Before marking merge-ready, run the final gate — do not assume triage was complete.

Run the checks in `references/merge-gate.md`; each must return 0. **Ask GitHub, not
`agent-reviews`**: the two disagree, and GitHub's answer is the one branch protection enforces.

If any check is still `pending`, do not arm and do not wait: end this PR's pass as `updated` and let the
next sweep run the gate against a settled rollup. A bot review that lands after the gate creates an
unresolved thread on an already-armed PR, which then sits `BLOCKED` while every other signal reads green.

If any unresolved threads remain, loop back to Step 2 for those specific comments.

PR is **merge-ready** when ALL true:
- **No review-producing check still `pending`.** Run this gate only once `gh pr checks` shows an
  empty pending bucket — a late bot review otherwise lands on an already-armed PR and blocks it
  silently.
- GitHub's `reviewThreads` reports **0** unresolved (verified with the GraphQL query, not with
  `agent-reviews` — the two disagree, and GitHub's answer is the one branch protection enforces)
- No bot `CHANGES_REQUESTED` review remaining (dismissed in Step 4.7 if present)
- **No human `CHANGES_REQUESTED` review outstanding.** Check this explicitly with the query in
  `references/merge-gate.md` — branch protection is not a substitute, and resolving comment threads does
  NOT clear a review-level vote. If non-zero: mark the PR `blocked: human CHANGES_REQUESTED awaiting
  re-review` and do NOT arm auto-merge. The sweep can never clear this one on its own.
- `mergeable: MERGEABLE`
- All CI checks passing. GitHub auto-merge only waits on checks that branch protection marks
  **required**, so an in-flight non-required check is not covered by arming auto-merge — it can go
  red on an already-merged commit. This matches Step 4's auto-skip rule: a PR with `pending`/
  `queued` checks is skipped this sweep and retried next loop iteration.
- Review approved (if branch protection requires it)

When merge-ready, **enable GitHub auto-merge** on the PR. Do not add labels — the repo does not use a label-driven merge queue.

```bash
# Match the repo's merge strategy; squash is the default assumption.
# Read the repo's allowed methods first:
NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json squashMergeAllowed,rebaseMergeAllowed,mergeCommitAllowed

gh pr merge <number> --auto --squash   # or --rebase / --merge per repo config
```

**Auto-action rules:**
- Auto-merge enabled: report the PR as `✅ auto-merge armed`.
- `gh` errors with auto-merge not enabled for the repo: fall back to leaving the PR alone and report `✅ merge-ready (auto-merge disabled on repo)`. Do NOT merge directly.
- PR is a draft: skip — auto-merge cannot be armed on drafts. Report as `🔧 Updated, not yet ready`.
- Branch protection requires a human approval that isn't present: still arm auto-merge (GitHub holds it until approval lands).

PR is **refactored (scope expanded)** when this sweep landed a refactor via § 4.6. The PR may also be merge-ready — the refactor flag is additive and exists so the human can audit the autonomous structural change.

If blocked: record the structured reason for the final report. Blockers are now narrow — see "Hard Boundaries" below.

---

## Final Report (per sweep)

Use the layout in `references/report.md`. Buckets, in order:

| Bucket | Holds |
|---|---|
| `🔴 Default branch red` | Step 0.2 failures: workflow, head SHA, run URL. Report only. |
| `✅ Merge-ready (auto-merge armed)` | What was fixed and the merge method |
| `🛠️ Refactored (scope expanded)` | Root cause, commits, behavior-preservation evidence. Also armed when merge-ready. |
| `🔧 Updated, not yet ready` | What it is waiting for |
| `🚫 Blocked` | The structured reason |

## Running continuously

In Claude Code with the plugin: `/loop 15m /agent-workflows:babysit`. **15 minutes is the floor**: a sweep
fired faster than CI completes pays in full to learn nothing. `references/loop.md` has the cadence rules,
the self-paced mode, restricting to specific PRs, and what to do in an agent without `/loop`.

## Non-Negotiable Auto-Actions (no user prompts)

These all run without confirmation:
- Rebase onto the PR's own base branch
- Force-push with `--force-with-lease` after rebase or conflict resolution
- Apply fixes from bot comments at the root cause, **regardless of size**
- Resolve conflicts matching the auto-resolve rules
- Write coverage tests via the coverage-test-writer agent, or its fallback in § 4.5 (any size)
- Refactor source for testability when it unlocks coverage (extract function, split long method, inject dependency)
- Dismiss **bot** `CHANGES_REQUESTED` reviews once every thread is resolved (§ 4.7) — never human ones
- Enable GitHub auto-merge (`gh pr merge --auto`) on a merge-ready PR (§ 5). Never merge directly, and never add merge-queue labels.
- **Escalate to a larger refactor via `superpowers:subagent-driven-development`** (§ 4.6) when a fix's root cause requires extracting a unit, splitting a class, eliminating a duplicated pattern, threading a dependency, or touching files outside the PR's original diff. Behavior-preservation tests are mandatory; the refactor and the symptom-level fix go in separate commits; the PR appears in the report's `🛠️ Refactored` bucket for human audit.

## Hard Boundaries (auto-skip, mark blocked, continue)

Blockers are narrow and require **human judgment**, not just larger scope:

- **Semantic merge conflicts** that don't match auto-resolve rules — intent is unclear
- **Product or design decisions** — "which behavior do you want?", "should this be feature-flagged?", "is this the right UX?"
- **External blockers** — missing credentials, third-party API outages, dependencies on an unreleased upstream version
- **Refactor broke a previously-passing test** that the autonomous agent can't diagnose — § 4.6 requires behavior preservation
- **Coverage gaps where refactor + tests still can't reach the code** (e.g., the uncovered branch requires an external service mock the project doesn't have)
- **Merging a PR directly.** Auto-merge is armed and GitHub does the merge under branch protection; the sweep never runs `gh pr merge` without `--auto`.
- **Repairing a red default branch.** § 0.2 reports it and stops there. A failing push run is
  usually answered with a revert or a forward-fix PR, and that decision is larger than any
  auto-action in this skill — it changes what is on the default branch rather than what is on a
  branch waiting to join it.

Scope is **not** a blocker. "Out of scope," "files outside the PR's diff," "needs broader refactor," and "too risky" are now refactor triggers (§ 4.6), not stop conditions. Deferring those to a ticket converts engineering judgment into permanent backlog, which is the failure mode this skill exists to prevent.

For genuine blockers (the narrow list above): record the structured reason in the report and move to the next PR. The user reviews the blocked list at their cadence.
