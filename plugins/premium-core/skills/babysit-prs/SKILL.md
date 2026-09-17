---
name: babysit-prs
description: Use when you want every open PR in the repo kept merge-ready autonomously — auto-rebases stale branches onto main, triages bot comments, resolves conflicts where intent is clear, fixes CI failures at the root cause (including large refactors via subagent-driven-development when the fix requires it, not deferred to backlog), and enables GitHub auto-merge once the PR is green. Also reports — without fixing — a red default branch, since a push-run failure lands after its PR closes and is invisible to any PR-keyed check. Runs without prompting the user. For one specific PR with an interactive confirmation step, use pr-fix-all instead. Pair with /loop for continuous monitoring.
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
   answer to a short diagnosis.
3. **Every dispatched subagent gets an explicit cheap model.** Log triage, status summarising, and
   coverage-test writing are Haiku or Sonnet work — pass `model` on the Agent call. Reserve the
   caller's model for the refactor escalation in § 4.6, where reasoning depth actually pays.
4. **Ask `gh` for named fields, never bare output.** Every call in this skill already lists its
   `--json` fields; keep it that way and do not widen them "just in case".

**One sweep, one pass per PR.** A PR is visited once. If it is not resolvable this sweep, it carries
its state into the next one — which is exactly what the Step 0.5 fingerprint gate is for.

## Sweep Plan

> **Reading JSON from `gh`:** every `gh` call below that emits JSON is prefixed with
> `NO_COLOR=1 CLICOLOR_FORCE=0`. Both are required — see
> `${CLAUDE_PLUGIN_ROOT}/references/shared/gh-json-output.md`. Without the second, a shell that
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

Every other step here is keyed on an open PR. A workflow that fails on a **push to the default
branch** therefore cannot be seen by any of them: that failure happens *after* the PR closes,
which is exactly when the sweep stops looking. Without this step the report reads "all clean"
while the default branch is red.

Not hypothetical. A repo-restructure PR merged with every PR check green, and the post-merge
push failed — the merge commit's first parent made a freshly imported directory look newly
added, so a path-filtered linter re-linted the entire import. Two merges in a row were babysat
and neither surfaced it; it was found by someone reading the Actions tab by hand.

Run this **every sweep, before the PR loop, and even when there are no open PRs.** Zero open PRs
is precisely the case where the rest of the sweep has nothing to say and the branch can still be
broken.

```bash
DEFAULT=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json defaultBranchRef --jq '.defaultBranchRef.name')

# The branch name goes in a URL PATH segment, so a default branch containing a slash
# (`releases/v1`) would otherwise split the path and 404.
DEFAULT_ENC=$(jq -rn --arg b "$DEFAULT" '$b|@uri')
HEAD_SHA=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/{owner}/{repo}/commits/$DEFAULT_ENC" --jq '.sha' 2>/dev/null)

# Bail rather than query with an empty SHA. `gh run list --commit ""` does not match nothing
# as you might expect — it matches EVERYTHING, so the reduction below would then report the
# latest failure of each workflow across arbitrary unrelated commits as a failure on the
# current head. Measured, not assumed. Either way the step must say it could not check rather
# than imply nothing is wrong.
if [ -z "$DEFAULT" ] || [ -z "$HEAD_SHA" ]; then
  echo "::notice::default-branch health skipped — could not resolve $DEFAULT@HEAD"
else
  # --commit filters SERVER-side, so `--limit` applies to runs for this commit rather than to
  # the branch's recent history. Filtering client-side after `--limit 40` let a busy branch
  # push the failing run outside the window, and the filter then returned [] — a green report
  # for a red branch. Full SHA required; a short one matches nothing, silently.
  #
  # --branch as well as --commit: a SHA can be pointed at by more than one branch (after a
  # fast-forward, say), and without this a failure from some other branch's push run would be
  # reported as a failure on the default branch.
  RUNS=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh run list \
    --commit "$HEAD_SHA" --branch "$DEFAULT" --event push --limit 100 \
    --json workflowName,workflowDatabaseId,headSha,conclusion,status,createdAt,url 2>/dev/null)

  # `gh` prints nothing when it errors. jq 1.7.1 tolerates empty input (exit 0, no output),
  # so this is belt-and-braces rather than a fix for a reproduced failure — but it makes the
  # empty case explicit instead of resting on the jq build that happens to be installed.
  [ -n "$RUNS" ] || RUNS='[]'

  # Latest run per workflow: a workflow can be re-run, and an earlier failure superseded by a
  # later success is not news.
  #
  # Grouped by workflowDatabaseId, NOT workflowName. The name is a display label and two
  # workflow files may carry the same one — group by it and the workflow with the newer
  # successful run swallows the other's failure on the same head. The name is kept for
  # reporting, since an id means nothing to the reader.
  #
  # The `// .workflowName` fallback is defensive rather than a fix for something observed: a
  # null id has not been seen in practice, including for GitHub's own dynamic workflows, which
  # do carry ids. But jq's group_by would collapse every null into ONE group and report only
  # the newest of them, hiding the rest — so the fallback keeps a null no worse than grouping
  # by name, which is where this started.
  printf '%s' "$RUNS" | jq '
      group_by(.workflowDatabaseId // .workflowName) | map(sort_by(.createdAt) | last)
      | map(select(.status == "completed"
                   and .conclusion != "success"
                   and .conclusion != "skipped"
                   and .conclusion != "neutral"))'
fi
```

**Auto-action rules:**

- **Empty result** — say nothing. This is the normal case and does not belong in the report.
- **Any run returned** — report under `🔴 Default branch red` with the workflow name, the head
  SHA and the run URL. **Report only; do not fix.** A red push run usually needs a revert or a
  forward-fix PR, and choosing between those has a far larger blast radius than anything else
  the sweep does on its own. It is not a peer of "rebase a branch" or "reply to a bot", and it
  is deliberately excluded from the auto-actions list below.
- **Still `in_progress` or `queued`** — not a failure. The `status == "completed"` filter drops
  it; let the next sweep judge it.
- **The `gh run list` call fails** (Actions disabled, no permission) — skip silently. A repo
  without CI must not emit a red bucket every sweep.

This step is read-only and cheap: one `gh repo view`, one `gh api`, one `gh run list`. It runs
unconditionally and is never skipped by the gate below, which governs per-PR work only.

### 0.5 Skip Gate — do not redo work whose inputs have not changed

Each sweep records what it saw per PR. On the next iteration, compare the fingerprint above against
the record and skip the PRs that cannot have changed. This is the difference between a loop that
costs a full pipeline per PR per iteration and one that costs a single `gh pr list` when the repo is
quiet.

State lives in the git dir, so it is per-repo, survives across sweeps, and can never be committed
or need a gitignore entry:

```bash
STATE="$(git rev-parse --git-dir)/babysit-state.json"
[ -f "$STATE" ] || echo '{}' > "$STATE"
```

Fingerprint for comparison — everything that, if unchanged, means every step below would reach the
same conclusion it reached last time:

```
sig = "<sha>|<draft>|<mergeable>|<review>|<armed>|<failed>/<pending>/<total>"
```

**Decision per PR** — first match wins:

| Condition | Action |
|---|---|
| `draft == true` | **SKIP.** Auto-merge cannot be armed on a draft. Report as `not ready: draft`. |
| `armed == true` and `sha` unchanged | **SKIP.** Auto-merge is already armed and the branch has not moved; GitHub is holding it. Nothing to add. |
| `sig` unchanged and last outcome was `blocked` | **SKIP.** The blocker was human-judgement or external; none of its inputs moved. Re-report the same blocker without re-deriving it. |
| `sig` unchanged and last outcome was `merge-ready` | **SKIP.** Already handled; re-arming is a no-op. |
| `total == 0` | **FULL.** Zero checks is ambiguous — it means either the repo runs no CI, or CI has not been *created* yet on a just-pushed commit. Those are indistinguishable from the rollup alone, and treating the second as green would arm auto-merge before CI starts. Investigate rather than assume. |
| `sha` unchanged, `total > 0`, `failed == 0`, `pending == 0`, and last pass ended with zero unresolved comments | **FAST PATH.** Skip Steps 1-4 entirely. Go straight to Step 5's gate, which re-verifies cheaply and arms auto-merge. |
| anything else | **FULL.** Run Steps 1-5. |

**What each skip actually saves.** A FULL pass per PR spends roughly: one `gh pr checkout` plus a
rebase, two `agent-reviews` calls, a `gh pr checks`, and one subagent dispatch per failing check
(§ 4.1). SKIP spends nothing beyond the shared Step 0 call. FAST PATH spends one
`agent-reviews --unresolved` and one reviews query.

The gate is the *only* thing standing between a `/loop` and re-deriving every PR from scratch every
cycle, so a sweep over unchanged PRs should be nearly free. If a sweep over an idle repo is costing
real tokens, the gate is not matching — check the fingerprint before blaming the interval.

**Record the outcome** at the end of each PR's processing, whichever path ran:

```bash
# outcome ∈ merge-ready | refactored | updated | blocked | skipped
python3 - "$STATE" "<number>" "<sig>" "<outcome>" "<unresolved-count>" <<'PY'
import json, os, sys, tempfile

path, num, sig, outcome, unresolved = sys.argv[1:6]

# Tolerate a missing or corrupt state file. This runs unattended on a loop; a bad read must
# degrade to "no cached state" (every PR takes the FULL path once) rather than crash the sweep.
try:
    with open(path) as f:
        d = json.load(f)
    if not isinstance(d, dict):
        d = {}
except (FileNotFoundError, json.JSONDecodeError):
    d = {}

d[num] = {"sig": sig, "outcome": outcome, "unresolved": int(unresolved)}

# Atomic write. A truncating open() corrupts the file if interrupted mid-write, and the next
# sweep then fails to read it. Write a temp file in the same directory (os.replace is only
# atomic within one filesystem), fsync, then swap.
fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".tmp")
try:
    with os.fdopen(fd, "w") as f:
        json.dump(d, f, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)
except BaseException:
    os.unlink(tmp)
    raise
PY
```

The state file is a cache, never a source of truth. If it is lost or unreadable the only cost is one
sweep with no skips — so recovery is always "start clean and carry on", never "stop and report an
error".

Prune entries for PRs that are no longer open so the file does not grow without bound.

**Two hard rules on the gate:**
- A skip is only valid when the fingerprint is *identical*. If any component differs — including a
  check flipping from pending to green — take the FULL path. When in doubt, do the work.
- `--limit 100` is explicit because `gh pr list` defaults to 30. On a repo with more open PRs than
  the limit, the sweep would silently ignore the remainder. Raise it if the repo needs more, and say
  so in the report rather than truncating quietly.

For **each** open PR that the gate did not skip, run steps 1-5 below. Process PRs sequentially within the sweep (one at a time) so commits to the same branch don't conflict. Across the loop, the sweep itself is one iteration.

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
# Use --unresolved (not --unanswered): Step 5's merge gate is keyed on --unresolved, so a
# thread that was answered but never resolved must still surface here or the gate never clears.
npx agent-reviews --pr <number> --bots-only --unresolved --expanded --json

# Unresolved human comments
npx agent-reviews --pr <number> --humans-only --unresolved --json
```

Auto-action per comment:
- **Bot comment with concrete actionable suggestion** (Copilot, Sentry Seer, or any review bot configured on the repo): apply the fix at the root cause, regardless of size. For small targeted fixes (typo, missing null check, lint), commit per fix: `fix(review): <bot> - <one-line summary>`. For fixes that require a refactor (extract function, split unit, eliminate a duplicated pattern, thread a dependency), follow § 4.6 — dispatch `superpowers:subagent-driven-development` and commit as `refactor: <what>` plus a `fix:` for the specific symptom. Reply and resolve:
  ```bash
  npx agent-reviews --pr <number> --reply <COMMENT_ID> "Fixed in <SHA>" --resolve
  # or: --reply <COMMENT_ID> "Refactored in <SHA>" --resolve
  ```
  Do NOT defer because the fix grew larger than the literal suggestion.
- **Bot comment that's informational only** (suggestion the bot itself marks low-priority, "consider X" without rationale): no code change, but still reply and resolve — an open thread blocks the Step 5 gate whether or not it was actionable:
  ```bash
  npx agent-reviews --pr <number> --reply <COMMENT_ID> "Acknowledged — no change needed." --resolve
  ```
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

A failing GitHub Actions log is tens of thousands of tokens, and the main thread needs perhaps
twenty lines of it. Reading it here pins that payload into every later turn of the caller's session;
reading it in a subagent throws the payload away and keeps the answer.

Dispatch one agent per failing check, in parallel, with `model: "haiku"` (`"sonnet"` if the failure
looks like a genuine test regression rather than a build or lint error):

```
Agent(
  description: "Triage CI failure",
  model: "haiku",
  prompt: """
    PR #<number>, failing check "<name>", link <link>.

    Run:
      RUN_ID=$(echo "<link>" | grep -oE 'runs/[0-9]+' | cut -d/ -f2)
      gh run view "$RUN_ID" --log-failed

    The trailing path segment of the link is the JOB id, not the run id — `gh run view` 404s on it,
    which is why the run id is extracted above.

    Read the log yourself and reply with ONLY:
      FAILURE: <one line — the error, quoted exactly, shortest decisive line>
      FILE: <path:line the failure points at, or "unknown">
      CAUSE: <one or two lines of root cause>
      FIX: <one or two lines — what to change>
      FLAKE: <yes|no — yes only if the log shows a timeout, network error, or a known-flaky retry>

    Do not paste the log. Do not edit any file. Keep the whole reply under 20 lines.
  """
)
```

The main thread acts on those five fields. If a diagnosis comes back `unknown`/`unknown`, dispatch
**one** retry with `model: "sonnet"` and a note to widen the search to setup and dependency steps.
Still unknown after that: mark `blocked: CI failure not diagnosable from logs` and continue — do not
start reading the log here to "check for yourself".

`FLAKE: yes` counts as one of the two attempts in the auto-skip rules below; re-running a flaky job
is not a fix.

### 4.5 Coverage Gate (if the repo enforces one)

Only applies when the repo's CI has a coverage check that failed in Step 4 (e.g. a `jest --coverage` threshold, `cargo llvm-cov`, `swift test --enable-code-coverage` gate). Read the threshold and the uncovered lines out of the failing check's log — no external service.

1. Parse the coverage report from the failing run for files below threshold and their uncovered line ranges.
2. Dispatch the **`coverage-test-writer`** agent in parallel with `model: "sonnet"` — one per file, passing `(file, uncovered line ranges, current coverage %, threshold)`. The agent is allowed to refactor source code when doing so makes coverage easier (extract function, split a long method, inject a dependency for testing). No size gate. No user prompt.
3. Commit: `test: close coverage gap on new code` (or `refactor: extract <unit> to enable test coverage` if refactor was needed). Push.
4. Push and end this PR's pass as `updated`. **Do not wait for the coverage check to re-run.** The
   next sweep reads the new result and, if the gap remains, dispatches the second round then.
5. After two sweeps' worth of rounds, if the check still fails: mark PR `blocked: coverage gap remains after auto-write + refactor` and list the files.

### 4.6 Escalate to Refactor (no scope-based deferral)

When Step 2, Step 4, or Step 4.5 hits a fix that's larger than a one-spot edit — extract a unit, split a class, untangle a duplicated pattern, thread a dependency through several call sites — **do the refactor in this PR**. Do not mark `blocked: out of scope` and do not file a Linear issue to "come back to it later." Deferred refactors accumulate as tech debt that rarely gets paid down, which is precisely what this skill exists to prevent.

Escalation procedure (autonomous, no user prompt):

1. **Capture the root cause** as a `decision` node in the thinking-graph via the `think` tool, with `addresses` edges to the comment/CI failure/coverage gap that triggered it.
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

### 4.7 Dismiss Bot Change Request (if blocking)

After resolving threads in Step 2, clear any review-level `CHANGES_REQUESTED` vote left by a
**bot** — it blocks merge even when every thread is resolved, so Step 5 would otherwise arm
auto-merge on a PR GitHub will refuse to merge.

Follow `${CLAUDE_PLUGIN_ROOT}/references/shared/bot-review-dismissal.md` (use `<number>` as
`$PR_NUM`). Human `CHANGES_REQUESTED` reviews are never dismissed — those are handled in Step 2.

No matching bot review: skip silently and continue to Step 5.

---

### 5. Enable Auto-Merge, or Mark Refactored / Blocked

Before marking merge-ready, run the final gate — do not assume triage was complete.

**Ask GitHub, not `agent-reviews`.** When `required_conversation_resolution` is enabled on the base
branch, GitHub's own `reviewThreads` list is what gates the merge. `agent-reviews` is the right tool
for *triage* — it expands bodies and can reply and resolve — but it is not authoritative for
*gating*, and the two do disagree:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f query='
{ repository(owner:"OWNER", name:"REPO") {
    pullRequest(number: NUMBER) {
      reviewThreads(first: 100) {
        nodes { isResolved isOutdated path line
                comments(first: 1) { nodes { databaseId author { login } body } } }
      } } } }' \
  --jq '[.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved == false)] | length'
# must be 0 to proceed
```

Drop the `--jq` filter to see the bodies and `databaseId`s of whatever is still open, then hand those
ids to `agent-reviews --reply <id> --resolve` in Step 2.

**Do not arm while a review-producing check is still pending.** A bot review that lands *after* the
gate runs creates an unresolved thread on an already-armed PR. With
`required_conversation_resolution` on, that PR sits `BLOCKED` forever while every signal the sweep
knows how to query reads green — the loop reports "merge-ready, holding on checks" indefinitely and
never surfaces a reason. This gate therefore requires `gh pr checks` to show no `pending` bucket.

**Requires, not waits for.** If any check is still `pending`, end this PR's pass as `updated` and
move on; the next sweep runs the gate against a settled rollup. Do not idle here — that is the
polling this skill's Cost Discipline section forbids.

**PR-level comments are still excluded, and this query excludes them for free.** A bot may leave a
comment on the PR rather than a review thread; `agent-reviews` returns it with `path: null` and
`--resolve` reports `Thread resolution skipped (not a review comment thread)` while it still counts
as unresolved. `reviewThreads` never contains those, so no filter is needed. Reply to such a comment
if it is actionable, but do not expect resolving it to clear anything. Real examples safe to ignore
for gating: a bot announcing it is not enabled for the account, or a run-status summary.

**Gating only.** The triage fetches in Step 2 deliberately stay on `agent-reviews` and unfiltered:
they must surface every comment, PR-level ones included, so you can act on them.

If any unresolved threads remain, loop back to Step 2 for those specific comments.

PR is **merge-ready** when ALL true:
- **No review-producing check still `pending`.** Run this gate only once `gh pr checks` shows an
  empty pending bucket — a late bot review otherwise lands on an already-armed PR and blocks it
  silently (see above).
- GitHub's `reviewThreads` reports **0** unresolved (verified with the GraphQL query above, not with
  `agent-reviews` — the two disagree, and GitHub's answer is the one branch protection enforces)
- No bot `CHANGES_REQUESTED` review remaining (dismissed in Step 4.7 if present)
- **No human `CHANGES_REQUESTED` review outstanding.** Check this explicitly — branch protection is
  not a substitute, and resolving comment threads does NOT clear a review-level vote (only the
  reviewer re-reviewing does). Without a required-approving-reviews rule on the base branch, GitHub
  auto-merge will happily merge over a human's block:
  ```bash
  OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
  NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/$OWNER_REPO/pulls/<number>/reviews" \
    --jq '[.[] | select((.user.login | test("\\[bot\\]$")) | not)
                | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
           | group_by(.user.login) | map(last)
           | map(select(.state == "CHANGES_REQUESTED")) | length'   # must be 0
  ```
  Group first, then take each reviewer's latest — an APPROVED supersedes their earlier block, a
  COMMENTED does not. Filtering to CHANGES_REQUESTED before grouping counts stale blocks.

  If non-zero: mark the PR `blocked: human CHANGES_REQUESTED awaiting re-review` and do NOT arm
  auto-merge. This is the one blocker the sweep can never clear on its own.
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

```
Babysit sweep complete — N open PRs processed

🔴 Default branch red: 1
   main @ b47514f  Migration Lint — failed
                   https://github.com/OWNER/REPO/actions/runs/34630534815
                   Report only. Needs a revert or a forward-fix PR — not a sweep auto-action.

✅ Merge-ready (auto-merge armed): M
   #101  feat: add export endpoint (auto-rebased, 2 bot comments fixed) — auto-merge armed (squash)
   #103  fix: handle null user (CI fixed, coverage 91.2%) — auto-merge armed (squash)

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

PRs in `🛠️ Refactored` also have auto-merge armed, but they appear here so the human can audit the structural change before it lands. The refactor flag persists in the report until a human acknowledges it (by approving, merging, or commenting on the PR).

## Using with /loop

For continuous autonomous monitoring:
```
/loop 15m /premium-core:babysit
```

The loop fires the skill every 15 minutes. Each invocation does one full sweep over all open PRs. Blocked PRs stay in the report until a human resolves the blocker — the sweep won't retry blocked work until the underlying state changes (e.g., new push, new comment).

**15 minutes is the floor, not a default to tune downward.** A CI run takes minutes; a sweep fired
faster than CI completes re-reads the same pending state and pays a full sweep to learn nothing. If
the loop keeps reporting "checks still running", the interval is too short — raise it to 30m.

In dynamic mode (`/loop` with no interval), schedule the next wake at **1200s or more**. A sweep is a
fallback heartbeat, not a poller: pushes and new comments arrive on their own schedule and nothing
is lost by seeing them one cycle later.

Restricting to specific PRs narrows the sweep, but does not license a faster cadence:
```
/loop 15m /premium-core:babysit 123 456
```

## Non-Negotiable Auto-Actions (no user prompts)

These all run without confirmation:
- Rebase onto main
- Force-push with `--force-with-lease` after rebase or conflict resolution
- Apply fixes from bot comments at the root cause, **regardless of size**
- Resolve conflicts matching the auto-resolve rules
- Write coverage tests via the coverage-test-writer agent (any size)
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

Scope is **not** a blocker. "Out of scope," "files outside the PR's diff," "needs broader refactor," and "too risky" are now refactor triggers (§ 4.6), not stop conditions. Deferring those to Linear converts engineering judgment into permanent backlog, which is the failure mode this skill exists to prevent.

For genuine blockers (the narrow list above): record the structured reason in the report and move to the next PR. The user reviews the blocked list at their cadence.
