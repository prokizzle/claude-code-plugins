---
name: babysit-prs
description: Use when you want every open PR in the repo kept merge-ready autonomously — auto-rebases stale branches onto their base branch, triages bot comments, resolves conflicts where intent is clear, fixes CI failures at the root cause (including large refactors via subagent-driven-development when the fix requires it, not deferred to backlog), and, once a PR passes the merge gate, runs `gh pr merge --auto`, which merges it at once if GitHub allows that and otherwise enables auto-merge. Works in temporary git worktrees, so your checkout does not change. Also reports — without fixing — a red default branch, since a push-run failure lands after its PR closes and is invisible to any PR-keyed check. Runs without prompting the user. For one specific PR with an interactive confirmation step, use pr-fix-all instead. Pair with /loop for continuous monitoring.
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
session. Waiting for CI *inside* a sweep is therefore the most expensive thing this skill can do: it can
cost more tokens than the fix it was waiting on.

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
  --json number,headRefName,baseRefName,headRefOid,isDraft,mergeable,mergeStateStatus,reviewDecision,autoMergeRequest,statusCheckRollup,updatedAt \
  --jq '.[] | {
      n: .number,
      branch: .headRefName,
      base: .baseRefName,
      sha: .headRefOid,
      draft: .isDraft,
      mergeable: .mergeable,
      review: .reviewDecision,
      armed: (.autoMergeRequest != null),
      updated: .updatedAt,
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

State lives in `babysit-state.json` in the common git directory, so it is per-repo, survives across sweeps
and can never be committed. `references/skip-gate.md` has the script that creates it and the script that
records an outcome.

Fingerprint for comparison — everything that, if unchanged, means every step below would reach the
same conclusion it reached last time:

```
sig = "<sha>|<base>|<draft>|<mergeable>|<review>|<armed>|<failed>/<pending>/<total>|<updated>"
```

`updated` moves with every comment, so an answer to a blocked PR's question is seen. Record the value from Step 0, not
a newer one: a comment that arrives during the pass must change the next fingerprint. After a pass that wrote to the
PR itself, that costs one more look in the next sweep.

**Decision per PR** — first match wins. *Comments were read* means: the last outcome was `updated`, `refactored` or
`merge-ready`. After `blocked` or `skipped`, Step 2 may never have run.

| Condition | Action |
|---|---|
| `draft == true` | **SKIP.** A draft cannot be merged or armed. Report as `not ready: draft`. |
| `armed == true`, `sha` and `base` unchanged, `failed == 0`, `mergeable` is not `CONFLICTING`, `review` is not `CHANGES_REQUESTED`, comments were read, and either `pending > 0` or `sig` unchanged | **SKIP.** Auto-merge is already armed and GitHub is holding it, also when only the pending count moved. But if `updated` changed, first do the hold check below and run the two `agent-reviews` calls of Step 2. An open hold, any result or a failure means the FULL path. Otherwise skip and record the new `sig` with the old outcome and count. An armed PR with a failed check, a conflict or a requested change is stuck, not held: it falls through to the rows below. |
| `sig` unchanged and last outcome was `blocked` | **SKIP.** The blocker was human-judgement or external; none of its inputs moved. Re-report the same blocker without re-deriving it. |
| `sig` unchanged and last outcome was `merge-ready` | **SKIP.** Already handled; re-arming is a no-op. |
| `total == 0` | **FULL.** Zero checks is ambiguous — it means either the repo runs no CI, or CI has not been *created* yet on a just-pushed commit. Those are indistinguishable from the rollup alone, and treating the second as green would merge before CI starts. Investigate rather than assume. |
| `sha` and `base` unchanged, `total > 0`, `failed == 0`, `pending == 0`, `mergeable` is not `CONFLICTING`, `review` is not `CHANGES_REQUESTED`, comments were read, and last pass ended with zero unresolved comments | **FAST PATH.** Run the two `agent-reviews` calls of Step 2 first. If they return anything or fail, take the FULL path. If they return nothing, skip Steps 1, 3 and 4 and go to Step 5's gate, which re-verifies cheaply and then merges or arms auto-merge. |
| anything else | **FULL.** Run Steps 1-5. |

**Hold check** — do it before Step 1 for every PR that takes the FULL path, and again in Step 5. `references/holds.md`
prints what people wrote on the PR and says when that is a hold, such as "don't merge yet". With an open hold, turn
auto-merge off, never merge or arm the PR, and record `blocked`, also when Step 1 prints `STOP`.

**Record the outcome** at the end of each PR's processing, whichever path ran, with the script in
`references/skip-gate.md`. A pass that did not reach Step 2 records `-1` as its unresolved count, never `0`. The state file is a cache, never a source of truth: lost or unreadable means
one sweep with no skips, never an error. Prune entries for PRs that are no longer open.

**Two hard rules on the gate:**
- A SKIP row needs an *identical* fingerprint, except the draft row and an armed PR whose checks are still
  running, which still gets its new comments read. FAST PATH is the one shortcut for a changed fingerprint, such as checks going from pending to
  green. Any other difference takes the FULL path. When in doubt, do the work.
- `--limit 100` is explicit because `gh pr list` defaults to 30. On a repo with more open PRs than
  the limit, the sweep would silently ignore the remainder. Raise it if the repo needs more, and say
  so in the report rather than truncating quietly.

For **each** open PR that the gate did not skip, run steps 1-5 below. Process PRs sequentially within the sweep (one at a time) so commits to the same branch don't conflict. Across the loop, the sweep itself is one iteration.

---

### 1. Refresh Branch — Auto-Rebase onto the PR's Base

Before doing anything else, get the PR branch up to date with **its own base branch**: the `base` field from Step 0. That is often the default branch, but a PR can target a release branch or another PR's branch, and rebasing it onto anything else rewrites it wrongly. Stale branches cause confusing CI failures and unresolvable conflicts later.

**All work on a PR happens in a temporary git worktree** that `references/pr-branch.sh` makes, in git and in jj
repositories alike. The user's checkout, branches and bookmarks never change.

```bash
PRB="<this skill's folder>/references/pr-branch.sh"   # set it again in each Bash call; run from the repo
bash "$PRB" start <number> && bash "$PRB" rebase <number> && bash "$PRB" push <number>
```

> **AFTER `start`, RUN EVERY COMMAND INSIDE THE WORKTREE IT PRINTS.** Begin each Bash call with
> `cd "/the/printed/path" &&`, written out in full. Use absolute paths below it for every file you read or edit, and
> give it to every subagent with "work only in this folder". Anything else edits the user's own files. Dependencies
> and ignored files such as `.env` are not there: install what a command needs.

**Later pushes**: commit with git, then `bash "$PRB" push <number>`, and only after that reply `Fixed in <SHA>` or
resolve a thread. Never run `git push`, `jj git push` or `gh pr checkout` yourself.

**End every pass whose `start` succeeded** with `bash "$PRB" leave <number> --discard`, whatever its outcome. It
removes the worktree with everything this pass did not push. Never run it after a `start` that stopped. If `leave` itself
stops, report the path.

**Auto-action rules:**
- `push` prints `nothing to push` (no rebase was needed): continue silently.
- `merged, because the PR contains merge commits`: normal. A rebase would lose what was changed in those merges. Same rules as for a rebase.
- `not rebased: cannot push to this fork`: continue with Steps 2-5 without changing code. If the PR needs a code change or conflicts with its base, mark it `blocked: cannot push to this fork, needs its author`.
- `not rebased: open PRs are based on ...`: other PRs build on this branch, so it is never force-pushed. Continue. If it conflicts with its base, mark it `blocked: conflicts, and #N is based on it`.
- Pushed: continue per Step 1.5 (do not wait for the bots). If the user has the branch locally, the report tells them to update it.
- `rebase` exits 2, conflicts: drop to Step 3 with the rebase context.
- `STOP: ... moved since start` (someone else updated the remote): mark PR `blocked: remote diverged`, outcome `skipped`. The next sweep starts from the new head.
- `STOP: push rejected`: mark PR `blocked: push rejected: <git's own message, printed above the STOP line>`, outcome `skipped`. It can be a hook, a rule of the repository or missing access.
- `STOP: PR <n> already has a worktree ...`: another session works there, or an earlier run left it. Never work in it or remove it. Mark PR `blocked: worktree in use or left over: <path>`, outcome `skipped`, and put the script's message in the report.
- Any other `STOP: <reason>`: mark PR `blocked: <reason>`, but record the outcome `skipped` so the next sweep tries again. Continue to the next PR.
- **A push turns auto-merge off first** if it was on, so GitHub cannot merge the new commits before they are reviewed. A later sweep arms it again after the gate. If the `STOP` line says auto-merge was turned off, put that in the report.

### 1.5 Bot Re-review After a Rebase Push — Do Not Wait

A rebase push retriggers the review bots, and their new comments land minutes later. **Do not wait
for them.** A `--watch` here idles the session for up to five minutes and, worse, leaves the sweep's
whole context sitting in memory across that gap — see Cost Discipline above.

Instead, when Step 1 pushed a rebase:

- Triage whatever comments already exist (Step 2), then finish this PR's pass normally.
- End this PR's processing at Step 5 as `updated`, not `merge-ready`: the fingerprint changed, so
  the gate will take the FULL path next sweep and the bots' new findings get triaged then.
- Do **not** merge or arm auto-merge on this pass, and the same goes for every other push: the pass ends as
  `updated`. Otherwise a bot's `CHANGES_REQUESTED` on the new commits ends up racing the merge.

Branch needed no rebase (already up to date in Step 1): no bots were triggered, so continue straight
through to Step 5 as usual.

### 2. Triage Comments

```bash
# GH_REPO: without it the tool fails in a clone that has remotes for two GitHub repositories.
# Unresolved bot comments — highest priority, need a reply+fix.
# Use --unresolved (not --unanswered): a thread that only another bot answered must still surface.
# It hides a thread once a person (or this skill) has replied, even if it was never resolved. The Step 5
# gate asks GitHub and catches those.
GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --bots-only --unresolved --expanded --json

# Unresolved human comments
GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --humans-only --unresolved --json
```

If the tool fails, read the threads with the query in `references/merge-gate.md` § 1 and resolve them with its mutation.
Read the PR-level comments, which that query does not return, with `gh pr view <number> --json comments`.

Auto-action per comment:
- **Bot comment with concrete actionable suggestion** (Copilot, Sentry Seer, or any review bot configured on the repo): apply the fix at the root cause, regardless of size. For small targeted fixes (typo, missing null check, lint), commit per fix: `fix(review): <bot> - <one-line summary>`. For fixes that require a refactor (extract function, split unit, eliminate a duplicated pattern, thread a dependency), follow § 4.6 — dispatch `superpowers:subagent-driven-development` and commit as `refactor: <what>` plus a `fix:` for the specific symptom. Reply and resolve:
  ```bash
  GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  # or: --reply <COMMENT_ID> "Refactored in <SHA>" --resolve
  ```
  Do NOT defer because the fix grew larger than the literal suggestion.
- **Bot comment that's informational only** (suggestion the bot itself marks low-priority, "consider X" without rationale): no code change, but still reply and resolve — an open thread blocks the Step 5 gate whether or not it was actionable:
  ```bash
  GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Acknowledged — no change needed." --resolve
  ```
- **Human comment requesting a change**: apply the fix at the root cause, regardless of size. Files outside the PR's original diff are in scope when the root cause lives there — touch them. Commit + reply:
  ```bash
  GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  ```
- **Human comment requiring a product or design decision** (e.g., "which behavior do you want here?", "should this be feature-flagged?"), or asking not to merge yet: this is a hold (`references/holds.md`). Leave it unresolved, finish the other comments, and end the PR as `blocked: needs product decision — <one-line>`, without the merge in Step 5. Do NOT guess and do NOT reply asking for clarification.
- **Comment already addressed by a later commit**: reply with the SHA and resolve:
  ```bash
  GH_REPO=<owner/repo> npx agent-reviews@1 --pr <number> --reply <COMMENT_ID> "Already addressed in <SHA>" --resolve
  ```

### 3. Resolve Merge Conflicts

If Step 1's rebase produced conflicts, OR `gh pr view --json mergeable` reports `CONFLICTING`:

Apply every auto-resolve rule that fits, in the order given in `references/conflicts.md`: identical
sides, formatting versus logic, lock files, generated files, trivial changes on the base branch, and
comment-only conflicts. The file also has the commands to finish, inside the worktree.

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
2. Dispatch the **`coverage-test-writer`** agent in parallel with `model: "sonnet"` — one per file, passing `(worktree path, file, uncovered line ranges, current coverage %, threshold)`. The agent is allowed to refactor source code when doing so makes coverage easier (extract function, split a long method, inject a dependency for testing). No size gate. No user prompt. If the agent is not installed, follow `references/coverage-tests.md` instead.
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

If a previously passing test now fails, drop the refactor commits and mark the PR
`blocked: refactor broke <test>`.

**Refactors are auto-actions.** They do not need user confirmation. The safety net is: behavior-preservation tests pass, the refactor and fix are separate commits, and the final report flags the PR for human review.

### 4.7 Dismiss Bot Change Request (if blocking)

After resolving threads in Step 2, clear any review-level `CHANGES_REQUESTED` vote left by a
**bot** — it blocks merge even when every thread is resolved, so the Step 5 gate would never pass.

Follow `references/bot-review-dismissal.md` (use `<number>` as
`$PR_NUM`). Human `CHANGES_REQUESTED` reviews are never dismissed — those are handled in Step 2.

No matching bot review: skip silently and continue to Step 5.

---

### 5. Merge or Enable Auto-Merge, or Mark Refactored / Blocked

Before marking merge-ready, run the final gate — do not assume triage was complete.

Run the checks in `references/merge-gate.md`; each must return 0. **Ask GitHub, not
`agent-reviews`**: the two disagree, and GitHub's answer is the one branch protection enforces.

If this pass pushed anything, or any check is still `pending`, do not merge or arm, and do not wait: end this
PR's pass as `updated` and let the next sweep run the gate against a settled rollup. A bot review that lands after the gate creates an
unresolved thread on an already-armed PR, which then sits `BLOCKED` while every other signal reads green.

If any unresolved threads remain, loop back to Step 2 for those specific comments. On the FAST PATH,
start at Step 1, because nothing is checked out yet.

PR is **merge-ready** when ALL true:
- **No open hold.** Run the check in `references/holds.md` again now, also on the FAST PATH.
- This pass did not mark the PR `blocked`
- **No review-producing check still `pending`**
- GitHub's `reviewThreads` reports **0** unresolved
- No bot `CHANGES_REQUESTED` review remaining (dismissed in Step 4.7 if present)
- **No human `CHANGES_REQUESTED` review outstanding.** Check this explicitly with the query in
  `references/merge-gate.md` — branch protection is not a substitute, and resolving comment threads does
  NOT clear a review-level vote. If non-zero: mark the PR `blocked: human CHANGES_REQUESTED awaiting
  re-review` and do NOT merge or arm auto-merge. The sweep can never clear this one on its own.
- `mergeable: MERGEABLE`
- All CI checks passing, none `pending` or `queued`. GitHub auto-merge only waits on checks that branch
  protection marks **required**, so a non-required check can go red on an already-merged commit.
- Review approved (if branch protection requires it)

When merge-ready, and only then, run the block in `references/before-merge.md`. Right before the merge it reads the
base, head and status again, and it does not merge or arm a PR when:
- **its base is the head of another open PR**: report "merge-ready, waits for #N"
- **it comes from a fork, or its author has no write access**, and no person with write access approved this commit

Otherwise it runs `gh pr merge <number> --auto --squash --match-head-commit <sha>`. **That can merge the PR right
away**: GitHub merges directly when it already allows the merge (`mergeStateStatus` is `CLEAN`, `HAS_HOOKS` or
`UNSTABLE`), even if the repository has auto-merge disabled. Otherwise it enables auto-merge, and GitHub merges
later. Do not add labels — the repo does not use a label-driven merge queue. Squash is the default; first read what
the repo allows: `NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json squashMergeAllowed,rebaseMergeAllowed,mergeCommitAllowed`.

**Auto-action rules:**
- The block stopped before the merge: report and record what the table in `references/before-merge.md` says.
- Step 0 already showed `armed`: do not run the merge command again. Report `✅ auto-merge enabled`.
- `state` is `MERGED`: report the PR as `✅ merged now`.
- `autoMergeRequest` is set: report it as `✅ auto-merge enabled`.
- Neither, and `gh` said it goes to the merge queue: report `✅ in the merge queue`.
- `gh` errors because auto-merge is not enabled for the repo: GitHub does not allow the merge yet. Leave the PR alone and report `✅ merge-ready (auto-merge disabled on repo)`. Do NOT retry without `--auto` or with `--admin`.
- `gh` errors because the head commit changed: end the pass as `updated`; the next sweep runs the gate again.
- Branch protection requires a human approval that isn't present: still arm auto-merge (GitHub holds it until approval lands), unless the block stopped.

PR is **refactored (scope expanded)** when this sweep landed a refactor via § 4.6. The PR may also be merge-ready — the refactor flag is additive and exists so the human can audit the autonomous structural change.

If blocked: record the structured reason for the final report. Blockers are now narrow — see "Hard Boundaries" below.

---

## Final Report (per sweep)

Use the layout in `references/report.md`. Buckets, in order:

| Bucket | Holds |
|---|---|
| `🔴 Default branch red` | Step 0.2 failures: workflow, head SHA, run URL. Report only. |
| `✅ Merged now` | What was fixed and the merge method |
| `✅ Merge-ready (auto-merge enabled)` | The same. Also merge-ready PRs that wait for another PR, for an approval, or where the repo has auto-merge disabled. |
| `🛠️ Refactored (scope expanded)` | Root cause, commits, behavior-preservation evidence. Also merged or armed when merge-ready. |
| `🔧 Updated, not yet ready` | What it is waiting for |
| `🚫 Blocked` | The structured reason |

## Running continuously

In Claude Code with the plugin: `/loop 15m /agent-workflows:babysit`. **15 minutes is the floor**: a sweep
fired faster than CI completes pays in full to learn nothing. `references/loop.md` has the cadence rules,
the self-paced mode, restricting to specific PRs, and what to do in an agent without `/loop`.

## Non-Negotiable Auto-Actions (no user prompts)

These all run without confirmation:
- Rebase onto the PR's own base branch
- Force-push the PR's head branch with a lease, through `references/pr-branch.sh`, after rebase or conflict resolution
- Turn auto-merge off before pushing to a PR that has it on, and when a person asked to wait (`references/holds.md`)
- Apply fixes from bot comments at the root cause, **regardless of size**
- Resolve conflicts matching the auto-resolve rules
- Write coverage tests via the coverage-test-writer agent, or its fallback in § 4.5 (any size)
- Refactor source for testability when it unlocks coverage (extract function, split long method, inject dependency)
- Dismiss **bot** `CHANGES_REQUESTED` reviews once every thread is resolved (§ 4.7) — never human ones
- Run `gh pr merge --auto` on a PR that passed the merge gate (§ 5). It merges at once when GitHub already allows it, and enables auto-merge otherwise. Not for the two kinds of PR in the hard boundaries. Never add merge-queue labels.
- **Escalate to a larger refactor via `superpowers:subagent-driven-development`** (§ 4.6) when a fix's root cause requires extracting a unit, splitting a class, eliminating a duplicated pattern, threading a dependency, or touching files outside the PR's original diff. Behavior-preservation tests are mandatory; the refactor and the symptom-level fix go in separate commits; the PR appears in the report's `🛠️ Refactored` bucket for human audit.

## Hard Boundaries (auto-skip, mark blocked, continue)

Blockers are narrow and require **human judgment**, not just larger scope:

- **Semantic merge conflicts** that don't match auto-resolve rules — intent is unclear
- **Product or design decisions** — "which behavior do you want?", "should this be feature-flagged?", "is this the right UX?"
- **External blockers** — missing credentials, third-party API outages, dependencies on an unreleased upstream version
- **Refactor broke a previously-passing test** that the autonomous agent can't diagnose — § 4.6 requires behavior preservation
- **Coverage gaps where refactor + tests still can't reach the code** (e.g., the uncovered branch requires an external service mock the project doesn't have)
- **Merging or arming a PR while a person's request to wait is open** (`references/holds.md`).
- **Merging a PR that has not passed the § 5 gate.** A PR that has passed can be merged on the spot by `gh pr merge --auto`. The sweep never runs `gh pr merge` without `--auto` and `--match-head-commit`, and never with `--admin`.
- **Merging or arming a PR whose base is another open PR's head.** It would change that PR. Report "merge-ready, waits for #N".
- **Merging or arming a PR from a fork, or by an author without write access,** without an approval of the current commit from a person with write access.
- **Pushing to a base, default or protected branch, or force-pushing a branch other open PRs are based on.** The script refuses.
- **Repairing a red default branch.** § 0.2 reports it and stops there. A failing push run is
  usually answered with a revert or a forward-fix PR, and that decision is larger than any
  auto-action in this skill — it changes what is on the default branch rather than what is on a
  branch waiting to join it.

Scope is **not** a blocker. "Out of scope," "files outside the PR's diff," "needs broader refactor," and "too risky" are now refactor triggers (§ 4.6), not stop conditions. Deferring those to a ticket converts engineering judgment into permanent backlog, which is the failure mode this skill exists to prevent.

For genuine blockers (the narrow list above): record the structured reason in the report and move to the next PR. The user reviews the blocked list at their cadence.
