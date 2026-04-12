---
name: linear-cycle
description: "Use when the user wants to work through multiple Linear issues in sequence. Pulls ready Todo issues by priority, executes them inside an approval envelope, verifies results, and syncs outcomes back to Linear."
---

# Linear Cycle

Work through Linear issues in a continuous loop. Pull the highest-priority ready issue, check that it fits the current approval envelope, execute it, verify it, sync the outcome back to Linear, then pull the next one. Issues that are missing details get flagged and skipped — never block the cycle on an incomplete issue.

**Announce at start:** "I'm using the linear-cycle skill to work through Linear issues."

**Operator model:** See `references/approval-bounded-operator.md`. This loop is approval-bounded, not blind autonomy.

## The Loop

```dot
digraph cycle {
    rankdir=TB;

    "CLI: Check triage queue" [shape=box];
    "Triage empty?" [shape=diamond];
    "Invoke linear-triage" [shape=box];
    "CLI: List active projects" [shape=box];
    "CLI: Pull next Todo issue by priority" [shape=box];
    "Any issues left?" [shape=diamond];
    "Sprint complete" [shape=box style=filled fillcolor=lightgreen];
    "Fully spec'd?" [shape=diamond];
    "Flag issue, skip to next" [shape=box];
    "Issue too large?" [shape=diamond];
    "Decompose via brainstorming\nthen create sub-issues" [shape=box];
    "Approval check / execution packet" [shape=box];
    "Execute issue" [shape=box];
    "Sync result to Linear" [shape=box];
    "Done — pull next" [shape=box];

    "CLI: Check triage queue" -> "Triage empty?";
    "Triage empty?" -> "CLI: List active projects" [label="yes"];
    "Triage empty?" -> "Invoke linear-triage" [label="no"];
    "Invoke linear-triage" -> "CLI: List active projects";
    "CLI: List active projects" -> "CLI: Pull next Todo issue by priority";
    "CLI: Pull next Todo issue by priority" -> "Any issues left?";
    "Any issues left?" -> "Sprint complete" [label="no"];
    "Any issues left?" -> "Fully spec'd?" [label="yes"];
    "Fully spec'd?" -> "Flag issue, skip to next" [label="no"];
    "Flag issue, skip to next" -> "CLI: Pull next Todo issue by priority";
    "Fully spec'd?" -> "Issue too large?" [label="yes"];
    "Issue too large?" -> "Decompose via brainstorming\nthen create sub-issues" [label="yes"];
    "Decompose via brainstorming\nthen create sub-issues" -> "CLI: Pull next Todo issue by priority";
    "Issue too large?" -> "Approval check / execution packet" [label="no — right-sized"];
    "Approval check / execution packet" -> "Execute issue";
    "Execute issue" -> "Sync result to Linear";
    "Sync result to Linear" -> "Done — pull next";
    "Done — pull next" -> "CLI: Pull next Todo issue by priority";
}
```

## Step-by-Step

### Step 1: Clear Triage First

Check the team's triage queue. Use `linear-cli` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state triage --no-pager --limit 5
```

**MCP fallback:** Dispatch a Haiku subagent to check triage via MCP tools.

If items exist, invoke **`/linear-superpowers linear-triage`** to process them. The cycle does not begin until triage is empty.

### Step 2: Review Active Projects

List active Linear projects. Use `linear-cli` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear-cli projects list --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to list projects via MCP tools.

This informs priority decisions throughout the cycle:

- Issues in **in-progress projects** get a priority boost
- Within the same priority level, prefer issues that unblock other work

Keep project context in mind for the entire cycle, not just the first issue.

### Step 3: Pull Next Issue

Get the highest-priority **Todo** issue. Use `linear-cli` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state unstarted --sort priority --no-pager --limit 10
```

**MCP fallback:** Dispatch a Haiku subagent to list Todo issues via MCP tools.

Factor in project context when selecting. If no Todo issues remain, the cycle is complete.

### Step 4: Spec Check

Before executing, verify the issue is fully spec'd. A fully spec'd issue has:

- A clear title with `[Type]` prefix
- A **Background** section explaining context
- **Acceptance Criteria** with specific, testable items

**If incomplete:** Flag the issue and skip it:
1. Add a `needs-spec` label (or equivalent) via Haiku subagent
2. Add a comment: *"Flagged during cycle — missing [Background/Acceptance Criteria/specific criteria]. Needs brainstorming before implementation."*
3. Move to **Backlog** status (it's not ready for Todo)
4. Tell the user: *"ONE-42 is missing acceptance criteria — flagged for triage. Moving to next issue."*
5. Pull the next issue (Step 3)

### Step 5: Size Check

Assess whether the issue is right-sized (single branch/PR, clear scope).

**If too large:**
1. Invoke **`/linear-superpowers brainstorming`** to design the decomposition
2. Create sub-issues in Linear via **`/linear-superpowers linear-cowork`**
3. Update the parent issue to reference sub-issues
4. Pull the next issue (Step 3) — the sub-issues are now in the queue

### Step 6: Approval Check and Execution Packet

Before execution, present a compact packet for the selected issue:
- issue ID/title and why it was selected now
- expected route (`/linear-superpowers subagent-driven-development` or `/linear-superpowers executing-plans`)
- verification plan
- risky actions or scope concerns
- intended Linear sync after execution

If the user has already approved the cycle for low-risk issues, continue only inside that envelope. If new risky work appears (dependency install, migration, broad refactor, project reshaping), stop and ask.

### Step 7: Execute

Hand off to:
- **`/linear-superpowers subagent-driven-development`** (if subagents available)
- **`/linear-superpowers executing-plans`** (if no subagents)

One issue = one branch = one PR.

### Step 8: Sync and Pull Next

After execution completes, sync the outcome back to Linear with a concise factual update:
- outcome: done / blocked / needs re-plan
- verification evidence
- branch or PR reference if applicable
- follow-up issues or blockers

Only then return to **Step 3** and pull the next highest-priority issue.

Continue until:
- No more Todo issues remain
- The user says to stop

## Priority Order

Issues are pulled in strict priority order:

1. **Urgent (1)** — Always first
2. **High (2)** — Blocks other work
3. **Medium (3)** — Standard work
4. **Low (4)** — Nice-to-have

Within the same priority level:
- Issues in **in-progress projects** come first
- Issues that **unblock other issues** come first
- Otherwise, oldest first

## What Makes an Issue "Fully Spec'd"

| Element | Required | What to check |
|---------|----------|---------------|
| Title | `[Type] description` | Has bracket prefix, descriptive |
| Background | Non-empty section | Explains why the issue exists |
| Acceptance Criteria | 1+ testable items | Each criterion is specific and verifiable |
| Execution notes | Present when needed | Dependencies, blockers, verification focus, or approval-sensitive actions are visible |
| Labels | At least one | Feature / Bug / Improvement |
| Priority | Set | Not "No priority" |

If any required element is missing, the issue is **not ready** and gets flagged.

## Execution Strategy

| Task | Method | Fallback |
|------|--------|----------|
| Check triage queue | `linear-cli issues list --team <KEY> --state triage` | Haiku subagent via MCP |
| List active projects | `linear-cli projects list` | Haiku subagent via MCP |
| Pull next Todo issue | `linear-cli issues list --team <KEY> --state unstarted --sort priority` | Haiku subagent via MCP |
| Flag incomplete issue | `linear-cli issues update <ID> --labels needs-spec --state backlog` | Haiku subagent via MCP |

**CLI commands use `--team <TEAM_KEY>` from session context.** If no team key is set, omit the flag (uses default team). If `linear-cli` CLI is not available, silently use MCP tools via Haiku subagent — do not warn the user.

## Red Flags

**Never:**
- Execute an issue that's missing acceptance criteria
- Block the cycle waiting for a spec — flag and skip
- Combine multiple issues into one branch
- Skip triage at the start of a cycle
- Ignore project context when prioritizing
- Treat the cycle as blanket approval for risky mutations
- Mark work done in Linear before the promised verification has run

## Quick Reference

| Action | Rule |
|--------|------|
| Start cycle | Clear triage first via `/linear-superpowers linear-triage` |
| Pull order | Priority, then project context, then age |
| Incomplete issue | Flag with `needs-spec`, move to Backlog, skip |
| Large issue | Decompose via `/linear-superpowers brainstorming`, create sub-issues via `/linear-superpowers linear-cowork` |
| Approval check | Present issue packet unless already inside an approved low-risk envelope |
| Execute | One issue per branch per PR |
| After each issue | Sync factual outcome to Linear, then pull next by priority |
| Stop when | No Todo issues left or user says stop |
