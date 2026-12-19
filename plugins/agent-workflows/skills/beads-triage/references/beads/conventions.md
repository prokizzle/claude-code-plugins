# Bead Conventions

Shared by `beads-plan` (creating beads), `beads-triage` (triage drafts) and `beads-cycle` (spec
gate, labels, comments). beads is the source of truth.

How to read the files in this folder:

- A bare file name (`setup.md`) is a file in this folder.
- "Step N" is a step of the `beads-cycle` skill. If that skill is not installed, ignore the step
  number and follow the section itself.
- `<scratchpad>` is any temporary folder outside the repo. `<me>` is `git config user.name`.
- "Record the decision" means `bd comment` on the bead or epic it concerns. With the optional
  thinking-graph tools, also call `think({ type: "decision" })`.

## 1. Title

Short description, imperative, states the change. No `[Type]` prefix: type lives in the
`issue_type` field (`-t`). One rule for every bead, planned or triaged.

| Task kind | bd `type` | Branch / PR type |
|---|---|---|
| New functionality | `feature` | `feat` |
| Defect fix | `bug` | `fix` |
| Maintenance, dependencies, config | `chore` | `chore` |
| Restructure, no behaviour change | `task` | `chore` |
| Documentation | `task` | `chore` |
| Time-boxed investigation | `spike` | `chore` |

A caller may set its own prefix (port-planner: `[Android] <Feature>`). Then derive `type` from the
task kind, not the prefix.

Epics: plain feature name, no prefix. Phase sub-epics: `Tier <n>: <name>` or `Phase <n>: <name>`.

## 2. Description

`description` holds background only. Acceptance criteria go in their own field.

```markdown
## Background
<Why this exists. The problem it solves. Context from the plan Goal.>

## Notes
<Optional: constraints, links, the Linear identifier as plain text.>
```

A caller with a richer template (port-planner: Context, iOS Reference, Android Implementation,
What changes, What stays the same) puts those sections in `description`, and its
`## Acceptance Criteria` list in `acceptance_criteria`. Do not keep AC in both places.

`design` holds approach notes and the files or subsystems the plan names.

## 3. Acceptance criteria

`acceptance_criteria` field, checkbox list, 1+ testable items. Derived from the task steps and
its verification. The last item names the proof:

```
- [ ] <behaviour 1>
- [ ] <behaviour 2>
- [ ] Verified: `<test or build command>` passes
```

`bd lint` and `beads-cycle` Step 7 both read this field.

## 4. Labels

At least one per bead. Prefer area labels the repo already uses: `bd label list-all --json`.
Do not create near-duplicates of existing labels (`auth` vs `authentication`).

Complete registry. Every label below except `<area>` and caller labels is a **workflow label**:
`beads-plan` strips it from children when it decomposes a bead.

| Label | Meaning | Set by |
|---|---|---|
| `<area>` | Subsystem (`auth`, `billing`, `ui`) | beads-plan |
| caller labels | e.g. `port`, `tier-1`..`tier-5`, `backend-reuse`, `needs-new-backend` | caller |
| `triage` | Not yet triaged | Linear import. beads-triage removes it. |
| `needs-spec` | A product decision blocks the spec (drafted first, deferred with the question) | beads-triage, beads-cycle Step 7 |
| `wontfix` | Rejected, closed | beads-triage |
| `stalled` | In progress, no activity over 2 days | beads-cycle Step 3 |
| `needs-pr` | In progress, no PR recorded | beads-cycle Step 3 |
| `blocked`, `on-hold` | External wait, set by a person | user. Excluded from `bd ready` pulls. |
| `linear:todo`, `linear:backlog` | Mirror of the Linear state type | Linear import (`linear-import.md` section 7) |
| `linear-project` | Epic mirroring a Linear project | beads-cycle (`epics.md`) |
| `sentry`, `sentry-<slug>` | Sentry-sourced bead, and its Sentry project | Sentry intake (`sentry-intake.md`) |
| `cycle` | The cycle milestone itself | beads-cycle (`cycle-planning.md` section 2) |
| `cycle:<start>` | Member of a cycle | beads-cycle, or beads-plan only when the caller names the cycle |

Type lives in `issue_type`, not in a label. Do not add `Feature` / `Bug` labels.

## 5. Priority

bd `0` is highest. Default `2`.

| bd | Level | Use |
|---|---|---|
| 0 | Urgent | Production down, data loss, security hole |
| 1 | High | Blocks other work, major user-facing issue |
| 2 | Medium | Default feature work and normal bugs |
| 3 | Low | Nice-to-have, polish, tech debt |
| 4 | Backlog | Parked |

Linear priority on import: 1 Urgent = 0, 2 High = 1, 3 Medium = 2, 4 Low = 3, 0 None = 4.

## 6. Estimate

Integer minutes (`estimated_minutes`, `-e`). Right-sized bead: one branch, one PR, at most about
480 minutes. Comparables and calibration: `cycle-planning.md` section 8. Never mix
minutes and counts in one cycle.

## 7. Status and assignment

New beads are `open` and unassigned. `beads-cycle` Step 6 claims on selection
(`bd update <id> --claim`). Use `bd defer` only for a real wait (date or product decision).

## 8. Comments (progress and sync)

`bd comment <id> "<text>"`. Concise, factual:

```
Outcome: done | blocked | needs re-plan
Evidence: <tests, build, checks that ran>
Artifacts: <branch, PR url, docs>
Next: <continue | approval needed | follow-up bead id>
```

Record approvals the same way: `Spec drafted from <files>, approved by <user>`.

## 9. Linear is read-only

One-way import. Full rule: `linear-import.md` section 8. Also never change the
`external_ref` of a Linear-backed bead.
