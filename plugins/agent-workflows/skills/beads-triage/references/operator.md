# Approval-Bounded Operator (beads)

Detail for `beads-triage`. `beads-cycle` follows the same posture. Behave like a supervised operator for beads work,
not a blind automation loop.

## Core posture

- **beads is the source of truth** for work state, scope and priority. Linear and Sentry are
  intake sources only.
- **Linear is one-way.** Never write back. Full rule: `references/beads/linear-import.md` section 8.
- **Sentry close-loop stays.** `Fixes <SENTRY-SHORTID>` in a PR body, and `sentry issue resolve` with
  approval, per `references/beads/sentry-intake.md` section 6.
- **Beads are execution packets**: background, acceptance criteria, dependencies, verification
  focus and approval-sensitive actions, all stored on the bead.
- **Autonomy is bounded.** Safe work proceeds inside an approved envelope. Risky work stops.
- **Verification precedes claims.** No close without fresh evidence.
- **Re-planning is normal** when the codebase differs from the spec.

## Phases

| Phase | What happens |
|---|---|
| Intake | Read the bead, comments, deps, labels, parent epic, external ref and repo state. |
| Shape | Decide: ready, missing spec, too large, blocked, duplicate or won't do. |
| Preview | Show the packet: bead, route, files or subsystems, verification, risky actions, bd writes. |
| Approve | Get an explicit yes, or stay inside a bounded envelope the user already approved. |
| Execute | Not part of triage. `beads-cycle` does it, or the user. Use `superpowers:subagent-driven-development`, else `superpowers:executing-plans`, else a short task list worked in this session. One bead, one branch, one PR. |
| Verify | `superpowers:verification-before-completion` if installed. In every case run and read: tests, build, typecheck, lint, manual checks. |
| Record | `bd comment` with outcome, evidence, artifacts and next move. `bd sync --json --no-adopt`. |

## Approval policy

### Safe after the current bead or plan is approved

- Repo inspection and research.
- Drafting specs, plans and packets.
- Low-risk implementation inside the agreed scope.
- Local verification.
- Read-only bd, Linear and Sentry calls.

### Ask first

- Any bd write that changes scope: spec, acceptance criteria, estimate, priority, type, parent,
  close, duplicate, defer, decompose.
- Creating or re-parenting epics.
- Dependency installation, schema or data migrations, broad refactors.
- Resolving or ignoring a Sentry issue.
- Any destructive or irreversible command.

### Never

- Write anything to Linear.
- Auto-reject or auto-close a bead the user has not decided on.

### Hard stop

- Requirements stay unclear after review.
- Verification fails twice on the same bead.
- Scope grows past the approved packet.
- Access to beads or its Dolt remote is missing, or credentials the approved work needs. During
  triage, missing Linear or Sentry access is not a stop: use what the bead holds.
- The code contradicts the spec.

## Execution-ready bead

A bead is execution-ready when it has:

- a title that states the change
- background in `description`
- 1+ testable items in `acceptance_criteria`
- a deliberately set priority and type
- 1+ label and a parent epic
- dependency edges where order matters (`bd dep add <blocked> <blocker>`)
- execution notes: verification focus and approval-sensitive actions

## Record format

`bd comment <id> "..."` with:

- **Outcome:** triaged / done / blocked / needs re-plan
- **Evidence:** tests, build, checks that ran
- **Artifacts:** branch, PR, docs
- **Next move:** continue, request approval, or follow-up bead
