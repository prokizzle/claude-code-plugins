---
name: beads-triage
description: "Use when beads (bd) has untriaged work: beads labelled triage from the Linear import or Sentry intake, unlabelled beads, or open beads missing acceptance criteria, description, priority or epic. Brainstorms each into an execution-ready bead, or rejects, merges a duplicate, snoozes or backlogs it, with approval gates. Invoked by beads-cycle Step 1."
---

# Beads Triage

Process the beads triage queue. Every item leaves with a clear title, background, acceptance criteria, type, priority, label, parent epic and execution notes. Or it is rejected, merged into a duplicate, snoozed, or flagged `needs-spec` with the open question.

**Announce at start:** "I'm using the beads-triage skill to process the triage queue."

**Operator model:** approval-bounded. Detail: `references/operator.md`. Triage leaves beads machine-usable for `beads-cycle`, not just readable.

**References** (load the one a step names):

| File | Covers |
|---|---|
| `references/operator.md` | Posture, approval policy, execution-ready definition |
| `references/commands.md` | Queue queries, duplicate search, decision commands, spec write |
| `references/beads/setup.md` | Bootstrap, when run standalone |
| `references/beads/linear-import.md` | `triage` label origin, Linear dedup, re-sync |
| `references/beads/sentry-intake.md` | Sentry beads, won't-fix in Sentry |
| `references/beads/epics.md` | Parent epic choice, orphan epics |
| `references/beads/cycle-planning.md` | Spec gate (section 7), size gate and decompose (section 8) |
| `references/beads/conventions.md` | Title rule, type, label registry, priority, comment format |
| `references/beads/pr-and-close.md` | Sync exit codes (section 6) |
| `references/codebase-search.md` | Ground each draft in the code |

## Conventions

bd v1.3.0+, `--json` on reads, `--actor "<git user.name>"` on writes, bd priority `0` highest, estimates in minutes, `bd <cmd> --help` before any flag not in the references. Never print a token.

- **Linear is a one-way import.** beads is the source of truth. Never run `linear-cli issues update`, `linear-cli issues comment`, `bd linear push`, or `bd linear sync` without `--pull`. Reads are fine.
- No `bd`: stop and ask the user to install beads. Triage reads and writes beads only.
- `superpowers:brainstorming` is recommended, not required. Without it, ask the Step 3 questions and draft the packet directly.
- `<scratchpad>` is any temporary folder outside the repo.
- Format results as tables for the user. Never dump raw JSON.

## Entry

| Caller | Do |
|---|---|
| `beads-cycle` Step 1 | Skip bootstrap and sync, Step 0 just ran them. Take `cycle:<start>` and capacity as context. Return the summary from Step 7. |
| Standalone | Follow the bootstrap order at the top of `setup.md`. If `bd config get linear.team_id --json | jq -r .value` is non-empty, `bd linear sync --pull`, then the triage labelling in `linear-import.md` section 7. Then `bd sync --json --no-adopt`. Exit 2 or 4: hard stop. |

## Approval Gates

| Action | Gate |
|---|---|
| Decision per item (accept, reject, duplicate, snooze, backlog) | The user decides. Never auto-reject. |
| Writing a spec, AC, title, type, priority, labels, parent, execution notes | Show the draft packet, then ask. One yes covers that bead's packet. |
| Quick accept of a batch | Show the table (at most 10 beads), one yes for the table. |
| Rejecting (`bd close`) | The user's reject decision is the approval. Show the reason first. |
| Duplicate (`bd duplicate`) | Show both beads and the evidence, then ask. |
| Creating or re-parenting an epic | Show the plan, then ask (`epics.md`). |
| Decomposing, estimating | Ask (`cycle-planning.md` section 8). |
| Adding a dependency edge | Include it in the packet. |
| Ignoring a Sentry issue on reject | Separate yes. |
| Anything written to Linear | **Never.** |

**Hard stop:** requirements stay unclear after 3 questions (flag `needs-spec`, move on), a Dolt sync exits 2 or 4, or access to beads or its Dolt remote is missing. Missing Linear or Sentry access is not a stop: continue as Step 2 says.

## The Process

```dot
digraph triage {
    rankdir=TB;
    "1. Read queue" -> "Items left?";
    "Items left?" -> "7. Summary" [label="no"];
    "Items left?" -> "2. Present item" [label="yes"];
    "2. Present item" -> "Decision?";
    "Decision?" -> "Reject: wontfix + close" [label="reject"];
    "Decision?" -> "Search, then bd duplicate --of" [label="duplicate"];
    "Decision?" -> "bd defer --until" [label="snooze"];
    "Decision?" -> "3. Brainstorm spec" [label="accept"];
    "3. Brainstorm spec" -> "Product decision blocks?";
    "Product decision blocks?" -> "Flag needs-spec + defer" [label="yes"];
    "Product decision blocks?" -> "4. Write spec (approval)" [label="no"];
    "4. Write spec (approval)" -> "5. Too large?";
    "5. Too large?" -> "Decompose (approval)" [label="yes"];
    "5. Too large?" -> "6. Ready or Backlog" [label="no"];
    "Decompose (approval)" -> "6. Ready or Backlog";
    "Reject: wontfix + close" -> "Items left?";
    "Search, then bd duplicate --of" -> "Items left?";
    "bd defer --until" -> "Items left?";
    "Flag needs-spec + defer" -> "Items left?";
    "6. Ready or Backlog" -> "Items left?";
}
```

### Step 1: Read the queue

Queries: `commands.md` section 1.

| Tier | Members | Must clear? |
|---|---|---|
| 1 | Open beads labelled `triage` (Linear triage import, Sentry intake), open beads with no labels | Yes. `beads-cycle` does not continue while any remain. |
| 2 | Open work beads with no acceptance criteria, no description or no parent epic (Linear Todo/Backlog imports, hand-made beads) | Scope it. From `beads-cycle`: members of `cycle:<start>` and `linear:todo` beads first. Standalone: show counts by source, let the user pick. |

Exclude epics, milestones, `in_progress`, `deferred` and `needs-spec` beads. Present the queue:

```markdown
## Triage Queue (N items: T1 tier 1, T2 tier 2)

| # | Bead | Title | Source | Type | P | Missing | Age |
|---|------|-------|--------|------|---|---------|-----|
| 1 | app-a1 | Login fails on Safari | Linear ENG-12 | bug | 2 | AC, epic | 2d |
| 2 | app-b7 | NSInvalidArgumentException in Feed | Sentry WEB-IOS-20 | bug | 1 | AC | 1d |
| 3 | app-c3 | Add dark mode | local | task | 2 | labels, AC, epic | 1w |
```

Source comes from `external_ref`. Missing comes from the field checks plus `bd lint`.

### Step 2: Decide per item

Present one item with its description, comments (`bd show <id> --json --include-comments`) and source detail (Linear issue read-only via `linear-cli issues get`, Sentry via the Sentry MCP tool `get_sentry_resource`; without them, use what the bead holds and its link). Ask for a decision. Commands: `commands.md` section 3.

| Decision | Meaning | Result |
|---|---|---|
| Accept | Real work | Step 3 |
| Quick accept | Already passes the spec gate; only bookkeeping is missing (labels, epic, priority) | Batch table, one yes, write, Step 6 |
| Reject | Will not be done | Label `wontfix`, remove `triage`, `bd close -r "Won't fix: <reason>"`. Sentry: offer ignore. Linear: local only. |
| Duplicate | Covered elsewhere | Search first (`commands.md` section 2). Move missing labels, AC and cycle label to the kept bead, then `bd duplicate <dup> --of <keep>` and a comment. |
| Snooze | Not now, revisit soon | `bd defer <id> --until +1w --reason "..."`. Keeps `triage`. Auto-wakes. |

Quick accept never uses `bd update --claim`. Claiming belongs to `beads-cycle` Step 6.

### Step 3: Brainstorm into a spec

A lightweight pass of `superpowers:brainstorming`, not a full design. Conversational and quick:

- Ground in the code per `references/codebase-search.md`. For wide searches, use a search subagent if the agent has one; otherwise search in this session.
- For Sentry beads, read the culprit and stack. Use the Sentry MCP tool `analyze_issue_with_seer` only for P0/P1 or on request.
- Ask the user 1-3 clarifying questions about scope.
- Draft only what is missing. Show the source files next to each part.

Draft packet:

```markdown
### app-a1: Login fails on Safari   (Linear: ENG-12)

**Title:** Fix blank screen after OAuth redirect on Safari
**Type:** bug | **Priority:** 1 | **Labels:** auth, web | **Epic:** app-e2 Auth revamp

**Background:**
Safari drops the URL fragment on some redirect types, so the callback cannot parse the token.

**Steps to Reproduce:** (bugs only)
1. Sign in with OAuth on Safari 17. 2. Observe a blank screen after redirect.

**Acceptance Criteria:**
- [ ] OAuth redirect works on Safari 17+ (desktop and iOS)
- [ ] Token parses from the callback URL on all major browsers
- [ ] Safari is in the CI browser matrix

**Execution notes:**
- Dependencies: none (or `bd dep add app-a1 <blocker>`)
- Verification focus: Safari callback path, CI matrix
- Approval-sensitive actions: none
```

Title rule: `conventions.md` section 1 (no `[Type]` prefix; type is the `issue_type` field). Bugs get a `## Steps to Reproduce` section; `bd lint` checks for it. Required elements: `cycle-planning.md` section 7.

A product or UX decision blocks the draft, the AC has two readings, or the user rejects the draft: flag `needs-spec` and defer with the exact question (`commands.md` section 5). Never flag without drafting first.

### Step 4: Write the spec

On approval, write per `commands.md` section 4. `-d` replaces the description, so merge the existing body first. Remove `triage` in the same update. Record the approval with `bd comment`. No epic fits: propose one per `epics.md` section 3.

Linear-backed beads keep the local edit on the next pull. Do not update the Linear issue.

### Step 5: Size check

Right-sized = one branch, one PR, at most about 480 minutes. Too large: decompose with `superpowers:brainstorming` per `cycle-planning.md` section 8, children with `--no-inherit-labels`, each child spec'd. Estimate only from comparables, with approval.

Blocked by another bead, a missing dependency or outside coordination: add the edge (`bd dep add`), say so, and ask whether it goes to Ready or Backlog.

### Step 6: Ready or Backlog

| Status | When | Command |
|---|---|---|
| Ready | Pull-able in a cycle | Leave `open`. Do not add `cycle:<start>`; cycle fill and promotion own that. |
| Backlog | Accepted, not soon | `bd defer <id> --reason "Backlog: <why>"` (no `--until`) |

Ask before sending an accepted bead to Backlog. Do not touch `linear:todo` or `linear:backlog`; the import keeps those as Linear-state mirrors.

Then the next item. Loop until Tier 1 is empty and the chosen Tier 2 scope is done.

### Step 7: Summary and sync

1. Record the decisions and reasons with `bd comment` on each bead not already commented. With the optional thinking-graph tools, also `think({ type: "decision" })`.
2. `bd sync --json --no-adopt`. Success needs exit 0, `.status=="ok"` and `.pushed==true`. Exit 2 or 4: hard stop.
3. Return this table (to the user, or to `beads-cycle`):

```markdown
| Outcome | Count | Beads |
|---|---|---|
| Ready | 3 | app-a1, app-b7, app-d2 |
| Backlog | 1 | app-c3 |
| Rejected | 1 | app-f9 |
| Duplicate | 1 | app-g4 -> app-a1 |
| Snoozed | 1 | app-h5 (until 2026-10-28) |
| needs-spec | 1 | app-k8: "<question>" |
| Decomposed | 0 | |
| Tier 2 left | 12 | out of scope this pass |
```

Name every Linear-backed bead closed here: its Linear issue stays open in Linear. After the next `bd linear sync --pull`, run the reopen check in `commands.md` section 7.

## Fully Triaged

| Element | Field | Required |
|---|---|---|
| Title | `title` | States the change |
| Background | `description` | Non-empty; bugs add Steps to Reproduce |
| Acceptance criteria | `acceptance_criteria` | 1+ testable items |
| Type | `issue_type` | bug / feature / task / chore / spike |
| Priority | `priority` | Confirmed with the user, 0-4 |
| Label | `labels` | 1+, and no `triage` |
| Epic | `parent` | Set (Sentry beads under `Sentry: <slug>`) |
| Execution notes | `notes`, deps | Dependencies, verification focus, approval-sensitive actions |
| Status | `status` | `open` (Ready) or `deferred` (Backlog, snooze, needs-spec), or `closed` (reject, duplicate) |

## Red Flags

**Never:**
- Leave a Tier 1 item untouched. Every item gets a decision.
- Auto-reject, or close without the user's decision.
- Accept without a spec, or skip acceptance criteria on an "obvious" bug.
- Guess a duplicate target. Search first, including closed beads.
- Pass `-d` without merging the existing description.
- Create a child without `--no-inherit-labels`; it copies `triage`.
- Send an accepted bead to Backlog without asking.
- Flag `needs-spec` without drafting first.
- Claim a bead, or add `cycle:<start>`, during triage.
- Write anything to Linear: no state, no comment, no `bd linear push`, no bare `bd linear sync`.
- Put `Fixes`, `Closes` or `Resolves` next to a Linear id anywhere. `Linear: ENG-12` is fine.
- Ignore a Sentry issue without its own yes.
- Print a token.

## Quick Reference

| Action | Rule |
|---|---|
| Queue | Tier 1 `triage` + no labels. Tier 2 missing AC, description or epic. |
| Each item | User decides: accept, quick accept, reject, duplicate, snooze |
| Accept | Brainstorm, draft packet, approval, one `bd update`, remove `triage` |
| Reject | `wontfix` label, `bd close -r`. Sentry ignore on a separate yes. |
| Duplicate | `bd search` first, move missing fields, `bd duplicate --of`, comment |
| Snooze | `bd defer --until +1w`. Keeps `triage`. |
| Backlog | `bd defer --reason` with no date |
| Large | Decompose per `cycle-planning.md` section 8 |
| Done | Tier 1 empty, Tier 2 scope done, `bd sync --json --no-adopt`, summary returned |
