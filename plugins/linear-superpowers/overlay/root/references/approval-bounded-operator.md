# Approval-Bounded Linear Operator

Linear Superpowers should behave like a supervised operator for Linear work, not a blind automation loop.

## Core posture

- **Linear is the source of truth** for work state, scope, and priority.
- **Plans are execution packets**: explicit files, dependencies, verification, and sync expectations.
- **Autonomy is bounded**: safe work can proceed inside an approved envelope; risky work stops for approval.
- **Verification precedes claims**: tests/build/checks before status updates that imply completion.
- **Re-planning is normal** when the codebase or issue reality differs from the original plan.

## Workflow phases

### 1. Intake
Gather the issue, comments, labels, project context, blockers, and current repository state.

### 2. Shape the work
Decide whether the issue is:
- ready for execution
- missing specification
- too large and needs decomposition
- blocked by dependency or sequence

### 3. Preview the execution packet
Before execution, present a compact packet containing:
- issue/project selected
- intended execution route
- expected files or subsystems
- verification plan
- risky actions or external mutations
- Linear updates likely to happen

### 4. Approval gate
Get explicit approval when required. If the user already approved a bounded cycle, continue only within that envelope.

### 5. Execute
Run the approved workflow (`subagent-driven-development` preferred, `executing-plans` as fallback), keeping work scoped to one issue/branch/PR.

### 6. Verify
Collect concrete evidence:
- tests
- build/typecheck/lint results
- notable manual checks
- unresolved concerns or follow-ups

### 7. Sync back to Linear
Update the issue with concise, factual status:
- what changed
- verification evidence
- blockers/follow-ups
- PR/branch link when applicable

## Approval policy

### Usually safe after approval of the current issue/plan
- repo inspection and research
- drafting plans and issue previews
- low-risk implementation inside agreed scope
- local verification
- drafting sync summaries for review

### Ask before proceeding
- dependency installation
- schema/data migrations
- broad refactors that change plan scope
- changing project/issue structure
- posting authoritative user-facing Linear comments if wording is uncertain
- any destructive or irreversible command

### Hard stop
- unclear requirements after review
- repeated verification failure
- discovered scope explosion
- blocked dependency or missing access
- plan and reality diverge materially

## What makes work execution-ready

A task or issue is execution-ready when it has:
- a clear goal
- explicit acceptance criteria
- clear file/system boundaries
- dependency notes if sequencing matters
- a verification plan
- a stated approval boundary for risky work

## Sync format

When syncing back to Linear, prefer concise updates with:
- **Outcome:** done / blocked / needs re-plan
- **Evidence:** tests/build/checks that ran
- **Artifacts:** branch, PR, docs, screenshots if applicable
- **Next move:** continue, request approval, or triage follow-up

## Design consequences for this plugin

- `linear-triage` should leave issues machine-usable, not just human-readable.
- `writing-plans` should produce operator-ready tasks.
- `linear-cowork` should preview project/issue structure before mutating Linear.
- `linear-cycle` should respect explicit approval boundaries before execution.
- `executing-plans` should stop at approval boundaries and sync outcomes back.
