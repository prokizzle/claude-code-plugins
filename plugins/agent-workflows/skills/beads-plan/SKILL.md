---
name: beads-plan
description: "Use when an implementation plan (for example from superpowers:writing-plans) must become beads work: an epic plus child beads with blocks dependencies, labels, priorities, estimates and acceptance criteria. Also use when beads-cycle decomposes an oversized bead, when port-planner or another skill must create many beads at once, or when re-running a plan must not create duplicates."
---

# Beads Plan

Turn a plan into a beads epic and child beads. One plan task = one bead = one branch = one PR. Everything is previewed and approved before any `bd create`. Re-running the same plan creates only what is missing.

**Announce at start:** "I'm using the beads-plan skill to turn this plan into beads."

**Operator model:** approval-bounded. Reading the plan, the repo and beads is safe. Every write in the Approval Gates table needs a yes. beads is the source of truth. Linear is a one-way import source: this skill never writes to Linear.

**References** (load the one a step names):

| File | Covers |
|---|---|
| `references/beads/conventions.md` | Titles, description template, type, labels, priority, estimates, comment format, PR wording. Shared with `beads-cycle`. |
| `references/graph-plan.md` | `bd create --graph` schema, prefetch, diff, build, dry-run, create, verify |
| `references/callers.md` | Input contracts: direct plan, `beads-cycle` decompose, `port-planner` |
| `references/beads/setup.md` | Bootstrap when beads is not initialized |
| `references/beads/epics.md` | How bd treats epics, project epics, orphans |
| `references/beads/cycle-planning.md` | Spec gate (section 7), size gate and decompose rules (section 8) |
| `references/beads/pr-and-close.md` | Sync exit codes (section 6) |
| `references/beads/linear-import.md` | Linear refs and the one-way rule (sections 6 and 8) |
| `references/beads/sentry-intake.md` | Sentry refs (section 4) |
| `references/codebase-search.md` | Ground context, files and estimates in the code |

## Conventions

- bd v1.3.0+. `--json` on reads, `--actor "<git user.name>"` on writes.
- Create with `bd create --graph <file> --json`. It is atomic: one transaction, one Dolt commit, all or nothing. Do not loop `bd create` per task.
- Identity key: metadata `plan_ref`. `plan:<slug>` on the epic, `plan:<slug>/<key>` on each child. `<key>` is lowercase (`t01`, `tier-2`). It never matches the Linear identifier pattern.
- `spec_id` = the plan file path, repo-relative.
- `bd create --graph` does **not** dedup. A rerun without the prefetch duplicates every bead (verified). The prefetch in Step 3 is mandatory.
- Priority: bd `0` is highest, `2` is default. Estimates are integer minutes.
- Any flag not shown in the references: run `bd <cmd> --help` first. Do not guess.
- `<scratchpad>` is any temporary folder outside the repo.
- Skills named here are recommended, not required. Without `superpowers:brainstorming` or `superpowers:writing-plans`, agree the goal and scope with the user, then write the plan yourself as a Markdown task list: per task a title, context, files, steps, acceptance criteria, verification and dependencies. Without `beads-cycle`, the user works the beads from `bd ready`.
- No `bd`: ask the user to install beads. If they do not want it, keep the plan as a Markdown file with the Step 5 preview table and full task bodies, and stop there. Keep the `plan_ref` keys in it so a later run can import it.
- Never print a token.

## Approval Gates

| Action | Gate |
|---|---|
| `bd init`, `bd bootstrap`, first Dolt push | Per `setup.md`. Ask once. |
| Creating the epic and child beads | Show the full preview (Step 5), then ask. |
| Updating an existing bead's description, AC, estimate, priority, labels or parent | Show old and new, then ask. |
| Stamping `plan_ref` on a bead matched by title | Ask. |
| Reopening a closed bead | Ask. Default is skip. |
| Closing, deferring or deleting a bead that left the plan | Ask. Default is report only. |
| Adding beads to a cycle (`cycle:<start>` label) | Ask. Only when the caller or user names the cycle. |
| `bd sync` | No prompt after the create was approved. First push to a remote: ask (`setup.md` section 5). |

**Hard stop** (tell the user, write nothing): the plan has a task with no verification step; two plan tasks share a key; the graph has a blocking cycle; `bd sync` exits 2 or 4; the user rejects the preview twice without saying what to change.

## Thinking-Graph (optional)

Without these tools, skip `recall` and put the decision in a `bd comment` on the epic.

| Tool | When |
|---|---|
| `recall({ query: "<plan feature> beads plan", crossProject: false })` | Step 1 |
| `think({ type: "decision" })` | After approval: the epic shape and the dependency rule |
| `learn({ type: "pattern" })` | Step 9, when a rerun found drift or a title match |

---

### Step 0: Bootstrap

`bd where --json | jq -e 'has("prefix")'`. Fails: follow the bootstrap order at the top of `setup.md` (approval). Then `bd sync --json --no-adopt` to pull before reading anything. Exit 2 or 4: hard stop.

### Step 1: Load the input

Identify the caller and its contract (`callers.md`):

| Input | Slug | Parent |
|---|---|---|
| Plan file (`docs/superpowers/plans/<date>-<feature>.md`) | File basename without `.md` | New plan epic, or an existing epic the user names |
| `beads-cycle` decompose of bead `<id>` | `<id>` | `<id>`'s epic, or `<id>` itself if it becomes an epic |
| `port-planner` task list | `<app-slug>-android-port` | New epic `[<App>] Android Port` with tier sub-epics |

Read the whole plan. Extract per task: key, title, type, context, steps, files, acceptance criteria, verification, dependencies, estimate hint, priority hint, approval-sensitive actions.

Repair before mapping: a task with no verification or no testable AC means the plan is not execution-ready. Fix it with `superpowers:writing-plans`, or with the user. Never invent AC to paper over a gap. No plan yet: `superpowers:brainstorming`, then `superpowers:writing-plans`.

### Step 2: Map tasks to beads

Map per `conventions.md`. Summary:

| Plan element | Bead field |
|---|---|
| Task name | `title` (plain imperative, no `[Type]` prefix; or the caller's title format) |
| Task context + plan Goal | `description` (Background section) |
| Steps + verification | `acceptance_criteria` (checkbox list) |
| Approach, files touched | `design` |
| Task kind | `type` (feature, bug, task, chore) |
| Area, tier, caller labels | `labels` (1+) |
| Priority hint | `priority` (default 2) |
| Estimate hint or comparables | `estimated_minutes` |
| "Depends on Task N" | edge `{from_key: this, to_key: N, type: blocks}` |
| Stable task id | `metadata.plan_ref`, plus `spec_id` |

Every child needs a parent epic. That keeps the `beads-cycle` spec gate green. A plan with 1-2 tasks: propose an existing epic first (`bd list -t epic --json`); 3+ tasks: a new plan epic.

Estimates: use comparables per `cycle-planning.md` section 8. Above 480 minutes: split the task or mark it for decompose in the preview. No comparables: say so; never present a guess as calibrated.

Leave beads unassigned and `open`. `beads-cycle` claims on selection. Do not add a cycle label unless the caller names the cycle.

### Step 3: Prefetch existing beads (idempotency)

Once, before the preview. Detail: `graph-plan.md` section 2.

```bash
bd list --all --has-metadata-key plan_ref --json -n 0 \
  | jq --arg s "plan:<slug>" '[.[] | select(.metadata.plan_ref == $s or (.metadata.plan_ref | startswith($s + "/")))]'
bd list --all --parent <epic-id> --json -n 0     # title fallback, only when the epic exists
```

`--all` is required, or closed beads are missed and recreated.

### Step 4: Diff

Classify each task:

| Class | Rule | Action |
|---|---|---|
| new | No bead with its `plan_ref`, no title match under the epic | Create |
| same | `plan_ref` matches, fields equal | Skip |
| drift | `plan_ref` matches, a field differs | Propose `bd update` (approval). `-d` replaces: merge first. |
| title match | No `plan_ref`, same normalized title under the epic | Propose stamping `plan_ref` (approval). Never change its `external_ref`: a Linear or Sentry ref is that bead's dedup key. |
| closed | Match is closed | Skip. Mention it. |
| orphan | Bead with this slug's `plan_ref` that the plan no longer lists | Report only |

Edges: an edge whose endpoint already exists uses `to_id` / `from_id` with the bead id. Existing parents use `parent_id`. Only new nodes go in the graph file.

### Step 5: Preview

Show everything in one message. Small plans (up to about 10 beads): full bodies. Larger plans: a table, plus the full bodies in a scratchpad file the user can open.

```
Epic: <title>  (new | existing <id>)   plan_ref plan:<slug>   spec_id <path>
Sub-epics: <tier epics or none>

| Key | Class | Title | Type | P | Est | Labels | Parent | Blocked by |
|-----|-------|-------|------|---|-----|--------|--------|------------|
| t01 | new   | Add auth | feature | 2 | 180 | auth | <epic> | - |
| t02 | drift | ... AC changed ...  | ...

Updates to existing beads: <id>: <field> old -> new
Skipped: <n> same, <n> closed.   Orphans: <ids or none>
Total new estimate: <minutes> (<n> beads)
Approval-sensitive tasks: <list or none>
```

Wait for a yes. Accept edits to titles, priorities, labels, estimates, order, splits, merges. Revise and re-preview. Nothing is written before the yes.

### Step 6: Create

1. Write the graph file to the scratchpad (`graph-plan.md` section 3). Validate with `jq empty`.
2. `bd create --graph <file> --dry-run --json`. Check `node_count` and `edge_count` against the preview. A cycle error is a hard stop.
3. `bd create --graph <file> --json --actor "<me>"`. Save the returned `ids` map (key to bead id).
4. Apply the approved updates and stamps, one `bd update` per bead.
5. Edges between two existing beads: `bd dep add <blocked> <blocker> --json` (idempotent; verified).

A failed create writes nothing. Fix the file and rerun from step 2. Do not retry blind.

### Step 7: Verify

```bash
bd show <epic-id> --json
bd list --all --parent <epic-id> --json -n 0 | jq length
bd lint <new non-epic ids...> --json # flags missing AC; epics need Success Criteria, so skip them
bd dep cycles --json                 # must be []
bd ready --exclude-type epic,milestone --json
```

Check: every new bead has AC, 1+ label, a parent, `plan_ref`. The beads you expect to start first appear in `bd ready`. Report any mismatch before syncing. Then record the decision, so the sync includes it.

### Step 8: Sync

`bd sync --json --no-adopt`. Success: exit 0, `.status=="ok"`, `.pushed==true`. Other results and exit codes: `pr-and-close.md` section 6. `.status=="no-remote"`: bootstrap is incomplete; go back to `setup.md` section 5.

### Step 9: Summary

Return the `ids` map, the epic id, counts (created, updated, skipped, orphans), total estimate, and the first ready beads. Hand-off: `beads-cycle` runs the work, or the user starts from `bd ready`. A caller skill continues from its own next step.

---

## Red Flags

**Never:**
- Run `bd create` before the preview is approved.
- Create without the Step 3 prefetch, or prefetch without `--all`.
- Loop single `bd create` calls for a plan. Use one graph file.
- Overwrite an `external_ref` that points at Linear or Sentry.
- Write to Linear: no `linear-cli issues create/update/comment`, no `bd linear sync --push`, no bare `bd linear sync`.
- Put `blocks` edges on the project epic. Gate phases with sub-epics instead (`graph-plan.md` section 4).
- Close, defer or reopen a bead to match the plan without asking.
- Pass `-d` without merging the existing description.
- Create a bead with no acceptance criteria, no label or no parent.
- Invent verification or AC the plan does not support.
- Assign beads or add cycle labels the caller did not ask for.
- Skip `bd sync --json --no-adopt` at the end, or ignore a non-zero exit.

## Quick Reference

| Item | Rule |
|---|---|
| Trigger | Have a plan, want beads, not code |
| Identity | `metadata.plan_ref` = `plan:<slug>/<key>`; epic `plan:<slug>` |
| Create | `bd create --graph <file> --json`, after `--dry-run` |
| Dedup | Prefetch with `--all`, then title under epic |
| Dependencies | Graph `edges`, `from_key` is blocked by `to_key` |
| Phases | Sub-epic per phase, `blocks` between sub-epics |
| Spec | Background in `description`, AC in `acceptance_criteria` |
| Size | Minutes, at most about 480 per bead |
| Linear | Read-only source. Never written. |
| Finish | `bd lint`, `bd dep cycles`, `bd sync --json --no-adopt` |
