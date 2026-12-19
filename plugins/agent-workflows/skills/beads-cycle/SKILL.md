---
name: beads-cycle
description: "Use when the user wants to work through issues in sequence with beads (bd) as the tracker, wants beads set up in a repo, wants Linear issues imported into beads without duplicates, wants Sentry issues pulled into beads, or wants a cycle planned, spec'd, sized and executed from bd ready with one bead per branch per PR."
---

# Beads Cycle

A full work-cycle lifecycle, with beads as the source of truth. It bootstraps beads idempotently, stores the Dolt data on the repo's GitHub origin, re-syncs Linear by external ref, organizes work by epic and pulls in Sentry issues with dedup. Then it closes what is in flight before starting anything new: heal PRs, advance in_progress beads, groom, claim the top ready bead, execute it, verify, sync, pull the next.

**Announce at start:** "I'm using the beads-cycle skill to run a full cycle from beads."

**Operator model:** approval-bounded, not blind autonomy. Inspection, drafting and local verification are safe after the cycle is approved. Everything in the Approval Gates table needs a yes.

**References** (load the one a step names, not all of them):

| File | Covers |
|---|---|
| `references/loop.md` | Flow graph of the loop |
| `references/beads/setup.md` | Detect, init, bootstrap, hooks, jj, Dolt remote on GitHub, telemetry |
| `references/beads/linear-import.md` | Auth, team, first import, re-sync, triage labels, dedup, one-way rule |
| `references/beads/epics.md` | Linear project/parent to epic, orphans, epic close |
| `references/beads/sentry-intake.md` | Repo to Sentry project, filter, priority, dedup, close loop |
| `references/beads/cycle-planning.md` | Cycle model, capacity, actionability, promotion, spec and size gates |
| `references/beads/pr-and-close.md` | PR to bead mapping, branch, push, PR body, close and sync |
| `references/beads/conventions.md` | Shared bead rules: title, AC field, label registry, priority, comments |

## Conventions

- bd v1.3.0+. Dolt is embedded; no `dolt` binary is needed.
- Always pass `--json` on reads and `--actor "<git user.name>"` on writes. Actor resolution is not reliable otherwise.
- `bd show` and `bd update` return arrays. `bd create` returns one object.
- Priority: bd `0` is highest, `4` is backlog. Linear `1`=Urgent maps to bd `0`.
- Estimates are integer **minutes** (`-e`), not points.
- Any flag not listed in the references: run `bd <cmd> --help` before using it. Do not guess.
- Prefix every JSON `gh` call with `NO_COLOR=1 CLICOLOR_FORCE=0`.
- Never print a token (Linear, Sentry, GitHub).
- Other skills and tools named here are recommended, not required. See If A Skill Or Tool Is Missing.
- `<scratchpad>` is any temporary folder outside the repo.
- **Linear is a one-way import source.** After import, beads is the source of truth. Never write to Linear: no `linear-cli issues update`, no `linear-cli issues comment`, no `bd linear sync --push` or bare `bd linear sync`. Read-only `linear-cli` calls are fine. A PR body may cite `Linear: <ID>` as a plain reference, never `Fixes`/`Closes`/`Resolves <LINEAR-ID>`: Linear's GitHub integration would write back.

## Approval Gates

| Action | Gate |
|---|---|
| `bd init` (it auto-commits), `bd bootstrap` | Ask once. Show what it writes. |
| Adding or changing a Dolt remote, first `bd dolt push` | Ask once. The push creates `refs/dolt/data` and a visible branch `__dolt_remote_info__`. |
| First Linear pull for a team | Show the `--dry-run` count, then ask. Re-syncs of the same team need no prompt. |
| Creating or re-parenting epics | Show the plan, then ask. |
| Creating Sentry beads | Show the candidate list, then ask. |
| Creating a cycle, filling it, promoting deferred beads, carry-over | Ask. |
| Writing a spec or estimate, decomposing (`beads-plan`) | Ask. |
| Closing more than 2 beads during grooming | Ask. |
| Resolving a Sentry issue, posting a comment outside beads | Ask. |
| Any write to Linear | Never. Linear is one-way. No gate unlocks it. |
| Installing a dependency, a destructive or irreversible command, a schema or data migration, a broad refactor | Ask. |

**Hard stop** (unclaim per `pr-and-close.md` section 7, then tell the user): verification fails twice on the same bead; scope grows past the approved packet; access or credentials the bead needs are missing; the code contradicts the plan or spec; a Dolt sync exits 2 or 4.

## If A Skill Or Tool Is Missing

Only `bd`, `git` and `gh` are required. If one is missing, stop and ask the user to install it. For the rest, check what is installed, use the fallback, and keep every gate in this file.

| Missing | Do instead |
|---|---|
| `beads-triage` | Triage each bead yourself with the user: accept, reject, duplicate, snooze or backlog. Show a spec draft per `cycle-planning.md` section 7, write on approval, remove `triage`. |
| `beads-plan` | Decompose per `cycle-planning.md` section 8. |
| `pr-fix-all` | Read the failing checks and unresolved review threads with `gh`, fix each cause, push, re-check. |
| `babysit-prs` | Go through the open PRs one at a time the same way. |
| `reasoning` | Write down the options, evidence from the code, the choice and why. Show it to the user. |
| `superpowers:receiving-code-review` | Check each comment against the code. Fix the valid ones, answer the others with evidence. |
| `superpowers:subagent-driven-development`, `superpowers:executing-plans` | Write a short task list and work through it in this session, tests first. The same applies when the agent has no subagents. |
| `superpowers:systematic-debugging` | Reproduce the problem and find the root cause before you change code. |
| `superpowers:test-driven-development` | Write the failing test first, watch it fail, then write the smallest change that passes. |
| `superpowers:using-git-worktrees` | If the checkout is busy, work in a separate `git worktree` (jj repos: `jj workspace add`). |
| `superpowers:verification-before-completion` | Run the tests, build and lint for the change now, and check each acceptance criterion against the output. |
| Linear or Sentry access | Skip Step 0.1 or 0.3. Say so in the Step 0.4 summary. |

## Thinking-Graph (optional)

Without these tools, record the same facts with `bd comment` on the bead, epic or cycle milestone. For `recall`, read the comments on the last cycle milestone. Skip `recommend-skills`.

| Tool | When |
|---|---|
| `recall({ query: "beads cycle velocity blockers", crossProject: false })` | Step 0 |
| `think({ type: "code_fact" })` | After Step 0 status snapshot |
| `think({ type: "decision" })` | Cycle plan (Step 0.5), grooming (Step 5) |
| `recommend-skills({ query })` | Step 9, per bead |
| `learn({ type: "insight" \| "pattern" })` | Step 11 per bead, and at cycle end |

## The Loop

0 Bootstrap, 0.1 Linear sync, 0.2 Epics, 0.3 Sentry, 0.4 Status, 0.5 Cycle plan, then 1 Triage, 2 PR health, 3 Advance in_progress, 4 Active epics, 5 Groom, then repeat 6 Pull, 7 Spec, 8 Size, 9 Approve, 10 Execute, 11 Verify and sync until no actionable and no promotable bead remains. Graph: `loop.md`.

---

### Step 0: Bootstrap (idempotent)

Every check runs every cycle, top to bottom. Every write runs only when its check fails. Detail: `setup.md`.

| Check | If it fails |
|---|---|
| Telemetry asked on this machine (`bd metrics`) | Before any other bd command: ask once per machine. The setting is user-global. On a yes, `bd metrics off`. |
| `bd where --json \| jq -e 'has("prefix")'` | `.beads/` present: fresh clone, run `bd bootstrap --dry-run`, then `bd bootstrap --yes` (approval). No `.beads/` and `git ls-remote origin refs/dolt/data` returns a ref: `bd bootstrap --yes` too, never init. Neither: clean staged index, then `bd init --non-interactive --init-if-missing -p <prefix> --skip-agents` (approval). |
| After bootstrap, `.beads/` tracked in git | Untracked: the first machine never git-pushed its init commit. Tell the user. Do not make a new init commit. |
| `git config core.hooksPath` points at `.beads/hooks` | `bd hooks install --beads`. Optional in jj repos. |
| `git config beads.role` set | `git config beads.role maintainer` |
| `bd dolt remote list --json` exits 0 and is not `[]` | Exit 1 means no DB: go back to row 2. `[]`: add the GitHub origin (approval, `setup.md` section 5). An `origin` with a different URL: show both, ask. Never re-add over it. |
| `git ls-remote origin refs/dolt/data` returns a ref | First `bd dolt push` (approval), then git-push the init commit too. |
| Remote has data and the DB is initialized | `bd sync --json --no-adopt` to pull before planning. Exit 2 or 4: hard stop. |

### Step 0.1: Linear sync

Skip if the repo has no Linear team or there is no Linear access. Detail: `linear-import.md`.

1. Imported already? Only when `bd config get linear.team_id --json | jq -r .value` equals the team the user wants. Empty string = not set. Never test plain `bd config get` output: unset prints `(not set)` and exits 0. A different or empty team is a first import.
2. First import: `bd linear sync --pull --team <uuid> --dry-run`, show `stats.created`/`updated`/`skipped`, ask, run without `--dry-run`, then `bd config set linear.team_id <uuid>`.
3. Re-sync: `bd linear sync --pull`. Incremental and idempotent.
4. Every run, first or re-sync: label `triage` only the issues whose Linear state type is `triage` (`linear-cli triage list` also returns Backlog issues; filter per `linear-import.md` section 7), label Linear state (`linear:todo`, `linear:backlog`), and run the duplicate check (`linear-import.md` sections 6 and 7).

Always pass `--pull`. Bare `bd linear sync` also pushes. Never create a Linear-backed bead with `bd create` or `bd import` without the dedup check in `linear-import.md`: bd does not enforce unique external refs.

### Step 0.2: Organize by epic

Linear sub-issues already arrive as parent-child. Linear projects do not. Map each Linear project to one epic, put each root bead under its project epic, group orphans. Show the plan, then apply. Detail: `epics.md`.

### Step 0.3: Sentry intake

Skip without Sentry access. Resolve the repo's Sentry project(s), fetch unresolved and regressed issues, prefetch existing Sentry beads once, diff by exact external ref, show new candidates with proposed priority, create on approval under the project's Sentry epic. A closed bead whose issue regressed is reopened, not duplicated. Detail: `sentry-intake.md`.

### Step 0.4: Status

Run `bd status --json`, `bd count --by-status --json`, `bd list -s in_progress --json`. Record the snapshot, then show the user a short summary.

### Step 0.5: Cycle plan

beads has no cycles. A cycle is a pinned `milestone` bead labelled `cycle` and `cycle:<start-date>`, plus the `cycle:<start-date>` label on members. Epics stay free for project grouping. Capacity is the mean of the last up to 4 cycles, in one unit (minutes or count, never mixed). Fewer than two past cycles: propose a number and let the user set it. Never invent velocity. Linear has an active cycle on first adoption: propose mirroring its dates and members (approval). Underfilled means below about 70% of capacity with more than a third of the cycle left. Create, fill and promote only with approval. Detail: `cycle-planning.md`.

### Step 1: Triage

Untriaged = open beads labelled `triage`, plus open beads with no labels (`bd list --no-labels --json`). Invoke **`beads-triage`** on that set. Each bead leaves triage with a type, priority, at least one label and a parent epic, and without the `triage` label. Never skip this step. The cycle does not continue until none remain.

### Step 2: PR health

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --author @me --state open --json number,title,headRefName,baseRefName,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,url
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --author @me --state merged --limit 30 --json number,headRefName,body,url,mergedAt
```

- Map each PR to its bead by the bead id in `headRefName`, then by the `Bead:` line in the body. Detail: `pr-and-close.md`.
- Invoke **`pr-fix-all`** for failing checks and review feedback. For an unattended sweep across every PR, use **`babysit-prs`** instead.
- `mergeStateStatus` `BEHIND`: rebase. `DIRTY` with a non-trivial conflict: do not force-resolve. `bd comment` the bead, skip the PR, tell the user.
- A merged PR whose bead is still open: close it (Step 11c). Mark it in Sentry only with approval. Never in Linear.

### Step 3: Advance in_progress

Read `bd list -s in_progress --json`, `bd stale -d 2 -s in_progress --json`, `bd blocked --json` (dependency blocks) and `bd list -s blocked --json` (manual blocks, which `bd blocked` omits).

| Situation | Action |
|---|---|
| PR merged | Step 11c close |
| PR approved, checks green | Merge, then Step 11c close |
| Changes requested | Invoke `superpowers:receiving-code-review`, apply, re-check |
| Checks failing | Handled in Step 2 |
| Awaiting review | Leave it. Note it. |
| No PR (`bd list --has-metadata-key pr` misses it) | `bd label add <id> needs-pr`, `bd comment`, leave it |
| Stale over 2 days | `bd label add <id> stalled`, `bd comment` asking for unblock info, `bd unclaim <id> -r "stalled"` |
| Blocked by a dependency | Record the blocker. Leave it. |

Never start new work while an in_progress bead has no PR and no activity.

### Step 4: Active epics

`bd epic status --json` and `bd list -t epic -s in_progress,open --json`. Beads under an epic with work in flight win priority ties in Step 6. Close eligible epics with approval (`epics.md`).

### Step 5: Groom

Invoke **`reasoning`** in `decide` mode. Ground it with codebase search per `references/codebase-search.md`. Never hardcode one provider.

Inputs: `bd list -s open,deferred --sort priority --json -n 50`, active epics, what Steps 2 and 3 just closed, capacity from Step 0.5. Run `bd find-duplicates --json`, `bd lint` and `bd dep cycles`.

Outputs, applied with bd: reprioritize (`bd priority <id> <n>`), note spec gaps for Step 7 (record them in the decision; never label `needs-spec` here), add ordering deps (`bd dep add <blocked> <blocker>`), close obsolete beads (`bd close <id> -r "<why>"`, ask above 2). Record the decision.

### Step 6: Pull next

`bd ready -l cycle:<start> --exclude-type epic,milestone --exclude-label needs-spec,stalled,blocked,on-hold,needs-pr --json`. Drop beads assigned to someone else. Order: priority, then active epic, then unblocks the most (`dependent_count`), then oldest.

Actionable = in `bd ready` + spec'd (Step 7) + unflagged + free. "No actionable bead" is not "empty". Nothing actionable: promote per `cycle-planning.md` (at most 3 per pass, never `needs-spec`, within remaining capacity, approval), then re-pull. Cycle complete only when no promotable bead exists. Report the counts that led there.

Claim on selection, never before Step 0 pulled: `bd update <id> --claim --actor "<me>" --json`. A claim error means someone else holds it. Pick the next bead.

### Step 7: Spec gate

Required: clear title (no `[Type]` prefix, `conventions.md` section 1), non-empty description (background), at least 1 testable acceptance criterion in the `acceptance_criteria` field, priority, at least 1 label, a parent epic.

Draft the missing parts from codebase evidence. Show the draft, get approval, then write: `bd update <id> --acceptance "..."` (own field, safe). `-d` **replaces** the description, so merge with the existing body first. Record the approval with `bd comment`. Flag `needs-spec` and `bd defer <id> --reason "<the open question>"` only when a product decision blocks it. Detail: `cycle-planning.md`.

### Step 8: Size gate

Right-sized = one branch, one PR, at most about one working day (480 minutes). Unestimated: estimate from comparable closed beads, then `bd update <id> -e <minutes>` (approval). Too large: invoke **`beads-plan`** with the parent bead (approval). Children go under the same epic, ordered with `--deps blocked-by:<id>`, each spec'd and estimated. Move the parent out of the cycle, re-pull. Detail: `cycle-planning.md`.

### Step 9: Approval gate

Run `recommend-skills({ query: "<bead domain>" })` if available. Then invoke `reasoning` with the bead (`bd show <id> --json`), codebase context and in-flight work. Turn the result into an execution packet and present it to the user:

```
Bead: <id> - <title>   (Linear: <ID or none>, Sentry: <SHORTID or none>)
Why now: <one sentence>
Route: superpowers:subagent-driven-development | superpowers:executing-plans | this session
Verification: <how AC is proven>
Risky actions: <list or none>
Sync plan: bd sync, Sentry update (approval). Linear: none (one-way)
Approach: <key notes>
```

Continue automatically only if the user pre-approved low-risk work. Stop on a migration, dependency change, broad refactor, schema change, unclear route, or conflict with in-flight work.

### Step 10: Execute

One bead = one branch = one PR. Branch `<type>/<bead-id>-<slug>` off the repo default branch (jj repos: `jj new` + `jj bookmark create`). Execute through the route from Step 9. Recommended on any route: `superpowers:using-git-worktrees` when the checkout is busy, `superpowers:test-driven-development` for behavior changes, `superpowers:systematic-debugging` for bugs. Push the branch, then open a ready-for-review PR, never `--draft`. The PR body carries `Bead: <id>`, `Fixes <SENTRY-SHORTID>` and the plain reference `Linear: <LINEAR-ID>` where present. Never put a close word before a Linear id. Record the PR on the bead with `bd update <id> --set-metadata pr=<url>`. Long work: `bd heartbeat <id>`. Detail: `pr-and-close.md`.

### Step 11: Verify, sync, close, pull next

- **11a.** Invoke `superpowers:verification-before-completion`. No close without fresh evidence. First failure: return to Step 10 once. Second failure: hard stop.
- **11b.** `bd comment <id> "PR <url>. Verified: <evidence>."`
- **11c.** PR merged or the user accepts the work: `bd close <id> -r "PR #<n>; verified: <evidence>" --suggest-next --json`. A close refusal (open blocker, open children) is a signal. Do not `--force` without the user.
- **PR not merged yet** (the normal case): leave the bead `in_progress` with `pr` metadata. Run 11b and 11e, skip 11c and 11d. Step 2 or 3 closes it on a later pass. Its dependents stay out of `bd ready` until then.
- **11d.** Sentry follow-up per `pr-and-close.md`, with approval. No Linear follow-up: Linear is one-way.
- **11e.** `bd sync --json --no-adopt`. Success needs exit 0 with `.status=="ok"` and `.pushed==true`. Show any `auto-merged issue` lines from stderr. Exit codes: `pr-and-close.md` section 6.
- **11f.** `learn({ type: "insight" })` for this bead. Without it, put the lesson in the 11b comment so 11e syncs it. Feed the `unblocked` list from 11c into Step 6.

### Cycle complete

1. Show open members still labelled `cycle:<start>`. **Ask before carry-over.** Then create the next cycle milestone (approval, same cadence) and relabel them.
2. Close the old milestone (approval): `bd close <cycle-id> -f -r "cycle ended"`. It is pinned, so it needs `-f`.
3. `bd epic close-eligible --dry-run --json`, then close with approval.
4. `bd comment <epic> "<cycle summary>"` on each active epic.
5. Show velocity (this cycle vs capacity, same unit), and record any pattern worth keeping. Then `bd sync --json --no-adopt`.

---

## Red Flags

**Never:**
- Run `bd init` with staged changes, or where `.beads/` or remote Dolt history exists. Use `bd bootstrap`.
- Follow bd's `--reinit-local` hint, or re-add a Dolt remote over an existing one, without the user.
- Run bare `bd linear sync` when you mean import. It pushes too.
- Create a bead with a Linear or Sentry external ref without the `--all` exact dedup check.
- Store a bare `ENG-12` as external ref. Only the canonical `https://linear.app/<ws>/issue/ENG-12` is matched.
- Put a token in `.beads/config.yaml` or print it.
- Turn on `dolt.auto-push` with more than one writer, or `bd dolt push` without pulling first.
- Claim a bead before Step 0 pulled the remote.
- Skip triage at cycle start.
- Create, fill, relabel or carry over a cycle without approval, or fill it past capacity.
- Start a new bead while an in_progress bead has no PR and no activity.
- Merge a conflicting PR without the user.
- Close more than 2 beads in grooming without asking.
- Execute a bead with no acceptance criteria.
- Flag `needs-spec` without first drafting a spec.
- Write a spec, estimate or decomposition without approval, or pass `-d` without merging the existing description.
- Estimate without comparables, invent velocity, or mix minutes and counts.
- Put more than one bead on a branch, or open a `--draft` PR.
- Close a bead before verification or before its PR merged, or `--force` a refused close without the user.
- Retry a failed verification more than once.
- Report the cycle complete while a promotable bead exists, or promote a `needs-spec` bead.
- Resolve a Sentry issue without approval.
- Write anything to Linear (state, comment, push), or put `Fixes`/`Closes`/`Resolves` before a Linear id.
- Skip the PR health check, or apply reasoning output without codebase grounding.

## Quick Reference

| Phase | Rule |
|---|---|
| Bootstrap | Check every run, write only on a miss. Initialized = `bd where --json` has `prefix`. |
| Linear | One-way. `--pull` only. Dry-run and approval per new team. Dedup by canonical URL with `--all`. PR cites `Linear: <ID>`, no close word. |
| Epics | Linear project = epic. Linear parent = parent-child. Orphans grouped by approval. |
| Sentry | `external_ref sentry-<SHORTID>`, exact match, prefetch once, reopen on regression. |
| Cycle | Pinned milestone + `cycle:<start>` label. Capacity = mean of last up to 4, one unit. |
| Ready | `bd ready -l cycle:<start> --exclude-type epic,milestone --exclude-label ...` |
| Claim | `bd update <id> --claim --actor <me>` |
| Spec | `--acceptance` field. `-d` replaces, so merge. |
| Size | Minutes. Right-sized is one PR, about one day. |
| Execute | One bead, one branch, one PR. Push first. Never draft. |
| Close | After merge: `bd close -r ... --suggest-next`. Always `bd sync --json --no-adopt`. |
| Stop when | No actionable and no promotable bead, a hard stop, or the user says stop. |
