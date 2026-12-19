# Caller Contracts

Detail for `beads-plan` Step 1. Each caller passes the same shape; `beads-plan` owns the preview,
dedup, create and sync. A caller never runs `bd create` itself.

## Common input

| Field | Required | Notes |
|---|---|---|
| Slug | yes | Stable across reruns. Becomes `plan:<slug>`. |
| Epic | yes | New: title + Goal/Architecture text. Existing: bead id. |
| Tasks | yes | Per task: key, title, kind, description, AC, verification, labels, deps |
| Phases | no | Ordered list of phase names and which task keys belong to each |
| Title format | no | Overrides the plain imperative title (`references/beads/conventions.md` section 1) |
| Fixed labels | no | Added to every bead (e.g. `port`) |
| Cycle label | no | `cycle:<start>`, only when the caller is filling a cycle |
| Plan path | no | Becomes `spec_id` |

## 1. Direct plan (user or `superpowers:writing-plans`)

- Input: a plan file, usually `docs/superpowers/plans/<date>-<feature>.md`.
- Slug: the file basename without `.md`. Keys: `t01`, `t02`, ... in plan order. Keep the key when
  a later plan edit renumbers tasks: match by title first, then reuse the old key.
- Epic: new plan epic for 3+ tasks; otherwise an existing epic the user picks.
- Deps: from the plan's "depends on" or "after Task N" lines. None stated and the tasks share
  files: propose sequential edges and say why in the preview.
- After sync: offer `beads-cycle` to execute. Without it, the user picks one bead from `bd ready` and
  works it alone, with `superpowers:subagent-driven-development` if it is installed.

## 2. `beads-cycle` decompose (Step 8)

Input: parent bead `<id>`, its epic, the cycle label, the parent's estimate.

1. Read `bd show <id> --json --include-comments`. Plan the split with `superpowers:brainstorming`,
   then `superpowers:writing-plans` into the scratchpad (without them: `SKILL.md` Conventions). One child = one PR.
2. Slug: `<id>`. Keys `c01`, `c02`, ...
3. Parent of the children (ask which):
   - Parent stays a task: children use `parent_id` = the parent's epic. The parent is then
     deferred: `bd defer <id> --reason "decomposed into <ids>"`.
   - Parent becomes an epic: `bd update <id> -t epic`, children use `parent_id` = `<id>`.
4. Labels: the parent's labels **minus** every workflow label in `references/beads/conventions.md` section 4
   (`triage`, `needs-spec`, `wontfix`, `stalled`, `needs-pr`, `blocked`, `on-hold`, `linear:todo`,
   `linear:backlog`, `linear-project`, `sentry`, `sentry-<slug>`, `cycle`, `cycle:<start>`), plus
   `cycle:<start>` on every child. Graph nodes do not inherit labels, so list
   them.
5. Order: `c02` blocked by `c01` and so on, unless the plan shows they are independent.
6. Preview the sum of child estimates against the parent's estimate. Far above it: say so; it is a
   calibration signal.
7. After create: `bd label remove <id> cycle:<start>` on the parent, then the defer or the type
   change from item 3 (both in the same approval).
8. Return the `ids` map. `beads-cycle` re-runs Step 6.

A Linear-backed or Sentry-backed parent keeps its `external_ref`. Children get only `plan_ref`.
Nothing is written to Linear.

## 3. `port-planner` (Phase 5)

Input: the feature inventory and tiers from port-planner Phase 4. Expect 20-80 beads.

| Item | Value |
|---|---|
| Slug | `<app-slug>-android-port` |
| Epic | `[<App Name>] Android Port`, labels `port`, description = port summary |
| Phases | One sub-epic per tier present: `Tier 1: Foundation` ... `Tier 5: Polish`, label `tier-<n>` |
| Title format | `[Android] <Feature Name>` |
| Description | port-planner's Context, iOS Reference, Android Implementation, What changes, What stays the same |
| AC | port-planner's Acceptance Criteria list, into `acceptance_criteria` |
| Labels | `port`, `tier-<n>`, and `backend-reuse` or `needs-new-backend` |
| Type | `feature` for screens and flows, `task` for setup and infra, `chore` for polish passes |
| Priority | Tier 1 = 1, Tier 2 = 2, Tier 3-4 = 2, Tier 5 = 3, unless the user says otherwise |
| Keys | `<tier>-<feature-slug>`, e.g. `t1-foundation`, `t2-feed`. Stable across reruns. |

Dependencies:

- Tier N blocks Tier N+1: one `blocks` edge per adjacent sub-epic pair (`graph-plan.md`
  section 4). Not N x M bead edges.
- Foundation (Gradle, Hilt, Material 3 theme, app structure) is the first Tier 1 bead. Every other Tier 1 bead is
  blocked by it. Later tiers inherit through the gate.
- Auth blocks each feature that needs a signed-in user: one bead edge each.

Preview: the table form with the full bodies in a scratchpad file (too many beads for one
message). Group the table by tier. Show bead counts and estimate totals per tier.

Rerun (port-planner run again after the iOS app changed): new features become new beads under the
right tier; removed features are reported as orphans, never closed automatically.
