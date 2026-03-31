---
name: linear-cycle
description: "Use when the user wants to work through multiple Linear issues in sequence. Loops through fully spec'd Todo issues by priority, executing each one and flagging incomplete issues for triage."
---

# Linear Cycle

Work through Linear issues in a continuous loop. Pull the highest-priority fully spec'd issue, execute it, then pull the next one. Issues that are missing details get flagged and skipped — never block the cycle on an incomplete issue.

**Announce at start:** "I'm using the linear-cycle skill to work through Linear issues."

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
    "Execute issue" [shape=box];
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
    "Issue too large?" -> "Execute issue" [label="no — right-sized"];
    "Execute issue" -> "Done — pull next";
    "Done — pull next" -> "CLI: Pull next Todo issue by priority";
}
```

## Step-by-Step

### Step 1: Clear Triage First

Check the team's triage queue. Use `linear` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear issue list --team <TEAM_KEY> --state triage --all-assignees --no-pager --limit 5
```

**MCP fallback:** Dispatch a Haiku subagent to check triage via MCP tools.

If items exist, invoke **linear-superpowers:linear-triage** to process them. The cycle does not begin until triage is empty.

### Step 2: Review Active Projects

List active Linear projects. Use `linear` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear project list --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to list projects via MCP tools.

This informs priority decisions throughout the cycle:

- Issues in **in-progress projects** get a priority boost
- Within the same priority level, prefer issues that unblock other work

Keep project context in mind for the entire cycle, not just the first issue.

### Step 3: Pull Next Issue

Get the highest-priority **Todo** issue. Use `linear` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear issue list --team <TEAM_KEY> --state unstarted --sort priority --all-assignees --no-pager --limit 10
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
1. Invoke **linear-superpowers:brainstorming** to design the decomposition
2. Create sub-issues in Linear via **linear-superpowers:linear-cowork** (Part 2)
3. Update the parent issue to reference sub-issues
4. Pull the next issue (Step 3) — the sub-issues are now in the queue

### Step 6: Execute

Hand off to:
- **linear-superpowers:subagent-driven-development** (if subagents available)
- **linear-superpowers:executing-plans** (if no subagents)

One issue = one branch = one PR.

### Step 7: Pull Next

After execution completes and the issue is marked Done, return to **Step 3** and pull the next highest-priority issue.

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
| Labels | At least one | Feature / Bug / Improvement |
| Priority | Set | Not "No priority" |

If any required element is missing, the issue is **not ready** and gets flagged.

## Execution Strategy

| Task | Method | Fallback |
|------|--------|----------|
| Check triage queue | `linear issue list --team <KEY> --state triage` | Haiku subagent via MCP |
| List active projects | `linear project list` | Haiku subagent via MCP |
| Pull next Todo issue | `linear issue list --team <KEY> --state unstarted --sort priority` | Haiku subagent via MCP |
| Flag incomplete issue | `linear issue update <ID> --label needs-spec --state backlog` | Haiku subagent via MCP |

**CLI commands use `--team <TEAM_KEY>` from session context.** If no team key is set, omit the flag (uses default team). If `linear` CLI is not available, silently use MCP tools via Haiku subagent — do not warn the user.

## Red Flags

**Never:**
- Execute an issue that's missing acceptance criteria
- Block the cycle waiting for a spec — flag and skip
- Combine multiple issues into one branch
- Skip triage at the start of a cycle
- Ignore project context when prioritizing

## Quick Reference

| Action | Rule |
|--------|------|
| Start cycle | Clear triage first via linear-triage |
| Pull order | Priority, then project context, then age |
| Incomplete issue | Flag with `needs-spec`, move to Backlog, skip |
| Large issue | Decompose via brainstorming, create sub-issues |
| Execute | One issue per branch per PR |
| After each issue | Pull next by priority |
| Stop when | No Todo issues left or user says stop |
