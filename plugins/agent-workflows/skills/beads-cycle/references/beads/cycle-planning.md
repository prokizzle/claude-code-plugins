# Cycle Planning, Actionability, Spec and Size

Detail for `beads-cycle` Steps 0.5, 6, 7 and 8. beads has no cycles, no team estimation scale and no
triage state. This file defines the equivalents.

## 1. Cycle model

| Concept | beads form |
|---|---|
| Cycle | One `milestone` bead, title `Cycle <start-date>`, `--due <end-date>`, labels `cycle` and `cycle:<start-date>` |
| Membership | Label `cycle:<start-date>` on each member (e.g. `cycle:2026-10-21`) |
| Project | Epic (see `epics.md`). Kept separate so a bead never needs two parents. |
| Velocity | Sum of `estimated_minutes`, or count, of beads closed inside a past cycle window. One unit per cycle plan. |

Keep the cycle bead out of `bd ready`: set it `pinned` (`bd update <cycle> -s pinned`). Pinned is a
frozen status and `ready` excludes it.

## 2. Current cycle

```bash
bd list --all -t milestone -l cycle --json -n 0
```

Read the start date from the milestone's `cycle:<start>` label (not the title). The active cycle is
the one whose start date is today or earlier and whose `due_at` is in the future. Two match: stop
and ask. None: **ask before creating one**. Ask the cycle length (default 2 weeks) and record it in
the milestone description, as below.

```bash
bd create "Cycle 2026-10-21" -t milestone -l cycle,cycle:2026-10-21 --due 2026-11-04 -d "Cycle length 14d. Capacity <N> min." --actor "<me>" --json
bd update <cycle-id> -s pinned --json
```

`bd ready` hides the milestone because it is pinned and because Step 6 passes
`--exclude-type epic,milestone`, so its own `cycle:<start>` label does not make it a member.

First adoption with Linear, when `linear-cli` is installed: if the team has an active Linear cycle
(`linear-cli sprint status --team <KEY> --output json --compact --no-pager`), propose mirroring
its start, end and members (approval). Output is one object (verified):
`{id, name, number, startsAt, endsAt, progress, scopeHistory, issues:{nodes:[...]}}`. Dates:
`.startsAt`, `.endsAt`. Members: `.issues.nodes[].identifier` (check the node fields when nodes
are present). Members are the beads whose
Linear identifier is in that cycle.

### Cycle end

1. Ask before carry-over. On a yes, create the next milestone (approval, same length), then
   `bd label add <ids...> cycle:<next>` and `bd label remove <id> cycle:<start>` per bead.
2. Close the old milestone (approval): `bd close <cycle-id> -f -r "cycle ended"`. `-f` is needed
   because it is pinned (`bd close --help`: "Force close pinned issues").

## 3. Capacity

Per past cycle (up to the last 4), sum closed estimates in its window:

```bash
bd list --all -s closed --closed-after <start> --closed-before <end> --json -n 0 \
  | jq '[.[] | .estimated_minutes // 0] | add'
```

`list` rows may omit `estimated_minutes`; if every value is null, fetch with `bd show <ids...> --json`.

Pick **one unit** for the whole plan and say which:

- Minutes, only if most closed beads in the window have an estimate. Linear estimates are not
  mapped on import, so imported history is usually null.
- Otherwise count, for both capacity and committed.

- Capacity = mean of those cycles, in the chosen unit.
- Fewer than two past cycles: there is no trend. Propose a number and let the user set it.
  On first adoption you may show `linear-cli sprint velocity --team <KEY>` as context, labelled as
  Linear points, not as capacity.
- Never state a velocity not derived from closed beads.

Committed = sum of estimates (or count) of open and in_progress beads with `-l cycle:<start>`,
excluding the milestone itself.
Underfilled = committed below about 70% of capacity with more than a third of the cycle left. At or
over capacity is never a reason to pull more in.

## 4. Fill (approval)

Candidates in order: open beads labelled `linear:todo`, then other open beads not in any cycle
(`linear:backlog` and local beads), then deferred beads. Same actionability test as
section 5. Show the proposal (bead, priority, estimate, epic, running total), get a yes, then:

```bash
bd label add <id1> <id2> <id3> cycle:<start> --json
```

Record the decision on the cycle milestone (`conventions.md`).

## 5. Actionability (Step 6)

```bash
bd ready -l cycle:<start> --exclude-type epic,milestone \
  --exclude-label needs-spec,stalled,blocked,on-hold,needs-pr --json
```

Both flags take comma lists (verified). `ready` already drops dependency-blocked, `in_progress`,
`blocked`, `deferred` and `closed` beads. Then filter locally:

| Check | How |
|---|---|
| Free | `assignee` empty or equal to the actor |
| Spec'd | Passes section 7 |

Ordering: `priority` ascending, then active epic (`epics.md` section 5), then `dependent_count`
descending, then `created_at` ascending.

## 6. Promote when nothing is actionable (approval)

1. Candidates: `bd list -s open --json -n 0` without the cycle label, then `bd list --deferred --json`.
2. Same actionability test. Skip `needs-spec`.
3. Cap: remaining capacity, and at most **3 per pass**.
4. Show which beads move and why. On a yes: `bd undefer <id>` for deferred ones, then
   `bd label add <ids...> cycle:<start>`.
5. Re-run Step 6.

Cycle complete only when neither query yields a promotable bead. Report the counts:
`N in cycle, all blocked or unspec'd; M outside, same`. That is a grooming signal.

## 7. Spec gate (Step 7)

| Element | Field | Required |
|---|---|---|
| Title | `title` | States the change, not the symptom only. No `[Type]` prefix (`conventions.md` section 1) |
| Background | `description` | Non-empty: why this exists |
| Acceptance criteria | `acceptance_criteria` | 1+ testable items |
| Priority | `priority` | Set deliberately (default 2 counts only if reviewed) |
| Label | `labels` | 1+ |
| Epic | `parent` | Set (Sentry beads under `Sentry: <slug>`) |

Gather grounding before drafting:

```bash
bd show <id> --json --include-comments
bd dep list <id> --json
```

Plus codebase search per `references/codebase-search.md`, and the Linear
issue or Sentry detail if referenced.

Draft only the missing elements. Show them with the files they came from. On approval write:

```bash
bd update <id> --acceptance "- [ ] ...
- [ ] ..." --json
bd update <id> --design "<approach notes>" --json        # optional
bd comment <id> "Spec drafted from <files>, approved by <user>"
```

`-d` **replaces** the description. To add background, read the current body, merge, then
`bd update <id> -d "<merged body>"`. For a long body write it to a scratchpad file and pass
`-d "$(cat <file>)"`. Never pass `-d` with only the new text.

For a Linear-backed bead, a local spec edit newer than the last sync survives the next pull (newest
wins). It is never written back to Linear: Linear is one-way (`linear-import.md` section 8).

Flag only when a product or UX decision blocks the draft, the AC has two readings with different
implementations, or the user rejected the draft:

```bash
bd label add <id> needs-spec
bd defer <id> --reason "<the exact question>"
bd label remove <id> cycle:<start>
```

## 8. Size gate (Step 8)

Estimates are minutes. Right-sized = one branch, one PR, at most about 480 minutes.

Comparables:

```bash
bd list --all -s closed --json -n 0 | jq '[.[] | select(.estimated_minutes != null)] | .[:20]'
```

No comparables: say so and propose a rough estimate; never present it as calibrated.

Show the estimate with a one-line rationale that cites the comparables. On approval:
`bd update <id> -e <minutes> --json`, then `bd comment <id> "Estimate <n> min: <rationale>"`.

### Decompose (approval)

1. Invoke `beads-plan` with the parent bead, its epic and the cycle label. It plans
   (via `superpowers:brainstorming` and `superpowers:writing-plans`) and creates the children.
   The rules below are what its output must satisfy; check them before re-pulling.
   `beads-plan` not installed: plan the split yourself, show it, and create the children with the
   commands below.
2. Children under the same epic as the parent, or under the parent if it becomes an epic:
   `bd create "<title>" --parent <epic-or-parent> --no-inherit-labels -l <labels> -p <n> -e <min> --acceptance "..." --deps blocked-by:<prev-child> --actor "<me>" --json`.
   Without `--no-inherit-labels` the child copies the parent's labels (`linear-project`, `sentry`,
   `triage`, `cycle:<start>`).
   Many children: `bd create -f plan.md --json` parses `## Title`, body as description,
   `### Priority`, `### Type`, `### Acceptance Criteria`, `### Labels`. It rejects `--parent` and
   `--dry-run`, and ignores `### Parent` and `### Estimate`. So follow it with
   `bd update <child> --parent <epic-or-parent> -e <min> --json` for each child.
3. Children's estimates should sum to about the parent's. If they sum to far more, say so out
   loud: the parent was underestimated, and that is a calibration signal.
4. Label children `cycle:<start>`. Remove the cycle label from the parent and
   `bd defer <parent> --reason "decomposed into <ids>"`, or convert it with `bd update <parent> -t epic`.
5. Re-run Step 6.
