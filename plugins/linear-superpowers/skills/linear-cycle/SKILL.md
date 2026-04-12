---
name: linear-cycle
description: Use when the user wants to work through multiple Linear issues in sequence. Full lifecycle - closes in-progress work, heals open PRs, grooms backlog, then pulls and executes the next Todo. Uses reasoning to decide what matters most at each step.
---

# Linear Cycle

Full sprint lifecycle loop. Before starting new work, close what's already in flight: check In Progress issues, heal open PRs, groom the backlog with reasoning, then pull the highest-priority Todo, execute it, and sync back. Never start new work while stale PRs or unresolved In Progress issues are blocking the queue.

**Announce at start:** "I'm using the linear-cycle skill to run a full sprint lifecycle."

**Operator model:** See `references/approval-bounded-operator.md`. This loop is approval-bounded, not blind autonomy.

## The Loop

```dot
digraph cycle {
    rankdir=TB;

    "1. Clear Triage" [shape=box];
    "Triage empty?" [shape=diamond];
    "Invoke linear-triage" [shape=box];
    "2. PR Health Check" [shape=box];
    "PRs need fix?" [shape=diamond];
    "Run pr-fix-all + rebase stale PRs" [shape=box];
    "3. Advance In-Progress" [shape=box];
    "In-Progress issues?" [shape=diamond];
    "Mark done / complete integration" [shape=box];
    "4. Groom Backlog (reasoning + auggie)" [shape=box];
    "5. Review Active Projects" [shape=box];
    "6. Pull Next Todo" [shape=box];
    "Any Todo issues?" [shape=diamond];
    "Sprint complete" [shape=box style=filled fillcolor=lightgreen];
    "7. Spec Check" [shape=diamond];
    "Flag + skip" [shape=box];
    "8. Size Check" [shape=diamond];
    "Decompose via brainstorming" [shape=box];
    "9. Reasoning: approval gate" [shape=box];
    "10. Execute issue" [shape=box];
    "11. Sync to Linear + pull next" [shape=box];

    "1. Clear Triage" -> "Triage empty?";
    "Triage empty?" -> "2. PR Health Check" [label="yes"];
    "Triage empty?" -> "Invoke linear-triage" [label="no"];
    "Invoke linear-triage" -> "2. PR Health Check";
    "2. PR Health Check" -> "PRs need fix?";
    "PRs need fix?" -> "Run pr-fix-all + rebase stale PRs" [label="yes"];
    "PRs need fix?" -> "3. Advance In-Progress" [label="no"];
    "Run pr-fix-all + rebase stale PRs" -> "3. Advance In-Progress";
    "3. Advance In-Progress" -> "In-Progress issues?";
    "In-Progress issues?" -> "Mark done / complete integration" [label="yes"];
    "In-Progress issues?" -> "4. Groom Backlog (reasoning + auggie)" [label="no"];
    "Mark done / complete integration" -> "4. Groom Backlog (reasoning + auggie)";
    "4. Groom Backlog (reasoning + auggie)" -> "5. Review Active Projects";
    "5. Review Active Projects" -> "6. Pull Next Todo";
    "6. Pull Next Todo" -> "Any Todo issues?";
    "Any Todo issues?" -> "Sprint complete" [label="no"];
    "Any Todo issues?" -> "7. Spec Check" [label="yes"];
    "7. Spec Check" -> "Flag + skip" [label="incomplete"];
    "Flag + skip" -> "6. Pull Next Todo";
    "7. Spec Check" -> "8. Size Check" [label="ready"];
    "8. Size Check" -> "Decompose via brainstorming" [label="too large"];
    "Decompose via brainstorming" -> "6. Pull Next Todo";
    "8. Size Check" -> "9. Reasoning: approval gate" [label="right-sized"];
    "9. Reasoning: approval gate" -> "10. Execute issue";
    "10. Execute issue" -> "11. Sync to Linear + pull next";
    "11. Sync to Linear + pull next" -> "6. Pull Next Todo";
}
```

---

## Step-by-Step

### Step 1: Clear Triage

Check the team's triage queue. Use `linear-cli` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state triage --no-pager --limit 10
```

**MCP fallback:** Dispatch a Haiku subagent to check triage via MCP tools.

If items exist, invoke **`/linear-superpowers linear-triage`** before continuing. The cycle does not proceed past triage until the queue is empty.

---

### Step 2: PR Health Check

Audit all open PRs before touching any code. This prevents stale branches from silently blocking merges.

**2a. List open PRs:**
```bash
gh pr list --author @me --state open --json number,title,headRefName,baseRefName,mergeable,reviewDecision,statusCheckRollup
```

**2b. Run pr-fix-all to heal CI failures and review feedback:**

Invoke **`/premium-core:pr-fix-all`** — this resolves lint failures, test failures, and review comments across all open PRs.

**2c. Rebase stale PRs:**

For each PR that is behind its base branch (mergeable = "CONFLICTING" or base has advanced):
```bash
gh pr checkout <NUMBER>
git fetch origin
git rebase origin/<BASE_BRANCH>
git push --force-with-lease
```

If a rebase has non-trivial conflicts (more than whitespace/minor), do not force-resolve — flag the PR in Linear with a comment explaining the conflict and skip it. Notify the user.

**2d. Mark Linear issues for merged PRs:**

For any PR that is already merged but its Linear issue is still In Progress, move the issue to Done and add a sync comment.

---

### Step 3: Advance In-Progress Issues

Check all issues currently in **In Progress** state. Do not start new work while existing work is stalled.

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state started --no-pager --limit 20
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

For each In Progress issue:

| Situation | Action |
|-----------|--------|
| PR merged and tests pass | Move issue to **Done**; add sync comment with PR link |
| PR open, CI passing, approved | Merge the PR; move to **Done** |
| PR open, CI failing | Already handled in Step 2 via pr-fix-all |
| PR open, awaiting review | Leave In Progress; note it; continue |
| No PR exists (expected to have one) | Flag with `needs-pr` label; add comment; leave In Progress |
| Stalled >2 days with no activity | Flag with `stalled` label; add comment asking for unblock info; move to **Backlog** |
| Blocked by another issue | Record blocker; leave In Progress; skip |

After advancing all In Progress issues, summarize what moved to Done and what remains In Progress.

---

### Step 4: Groom Backlog

Use **`/premium-core:reasoning`** combined with **auggie MCP** to groom the backlog before pulling new work. This ensures the queue reflects current context.

**4a. Fetch backlog issues:**
```bash
linear-cli issues list --team <TEAM_KEY> --state backlog --sort priority --no-pager --limit 30
```

**4b. Fetch codebase context via auggie:**

Dispatch a Haiku subagent to use `mcp__auggie__codebase-retrieval` to pull relevant context for the top backlog issues — architecture patterns, recent changes, known dependencies. This enriches the reasoning step.

**4c. Run reasoning over backlog:**

Invoke **`/premium-core:reasoning`** with the following inputs:
- Current backlog issues (title, priority, labels, description)
- Codebase context from auggie
- Active projects list
- What just completed in Steps 2 and 3

Ask reasoning to produce:
1. **Reprioritization suggestions** — issues whose priority should change given current context
2. **Spec gaps** — backlog issues likely to fail the spec check in Step 7; pre-flag them now
3. **Dependency ordering** — which backlog issues block others and should be pulled first
4. **Obsolete issues** — issues no longer relevant given recent completions

**4d. Apply grooming changes:**

For each reasoning output, dispatch a Haiku subagent to apply changes via MCP:
- Update priority if reasoning flagged a mismatch
- Add `needs-spec` label and move to Backlog if spec gap identified
- Add short factual comments explaining reasoning decisions
- Close or cancel obsolete issues (ask user first if more than 2)

---

### Step 5: Review Active Projects

List active Linear projects to inform priority for the execution phase:

**CLI (preferred):**
```bash
linear-cli projects list --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

Note which projects are In Progress vs planned. Issues in active, in-progress projects get a priority boost when there is a tie at the same priority level.

---

### Step 6: Pull Next Todo

Get the highest-priority **Todo** issue, informed by project context and reasoning output from Step 4:

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state unstarted --sort priority --no-pager --limit 10
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

**Selection order:**
1. Urgent (1) → High (2) → Medium (3) → Low (4)
2. Within same priority: in-progress project issues first
3. Within same priority + project: issues that unblock others first
4. Otherwise: oldest first

**Move to In Progress immediately upon selection:**
```bash
linear-cli issues update <ID> --state started
```

If no Todo issues remain, the sprint cycle is complete.

---

### Step 7: Spec Check

Before executing, verify the issue is fully spec'd:

| Element | Required |
|---------|----------|
| Title | `[Type] description` format |
| Background | Non-empty — explains why the issue exists |
| Acceptance Criteria | 1+ specific, testable items |
| Priority | Set (not "No priority") |
| Labels | At least one |

**If incomplete:** Flag and skip:
1. Add `needs-spec` label
2. Add comment: *"Flagged during cycle — missing [element]. Needs spec before execution."*
3. Move to **Backlog**
4. Announce: *"ONE-42 is missing acceptance criteria — flagged, moved to backlog. Pulling next issue."*
5. Return to Step 6

---

### Step 8: Size Check

Assess whether the issue is right-sized (single branch, single PR, clear scope).

**If too large:**
1. Invoke **`/linear-superpowers brainstorming`** to design the decomposition
2. Create sub-issues via **`/linear-superpowers linear-cowork`**
3. Update parent issue to reference sub-issues; move parent to Backlog
4. Return to Step 6 — sub-issues are now in the queue

---

### Step 9: Reasoning — Approval Gate

Before handing off to execution, invoke **`/premium-core:reasoning`** with:
- The selected issue (full description + acceptance criteria)
- Current codebase context from auggie (fetch if not already fresh from Step 4)
- Active projects and any related in-progress work
- Recent completions from this cycle

Ask reasoning to produce a compact **execution packet**:

```
Issue: <ID> — <title>
Why now: <1-sentence rationale>
Execution route: subagent-driven-development | executing-plans
Verification plan: <how to confirm AC is met>
Risky actions: <list or "none">
Linear sync plan: <what will be updated after>
Approach recommendation: <key architectural or implementation notes>
```

Present this packet to the user. If the cycle is already approved for low-risk work, continue automatically. Stop and ask if:
- Risky actions are non-trivial (migration, dependency change, broad refactor, schema change)
- Execution route requires clarification
- Reasoning flagged a conflict with existing in-progress work

---

### Step 10: Execute

Hand off to:
- **`/linear-superpowers subagent-driven-development`** (preferred — parallel subagents)
- **`/linear-superpowers executing-plans`** (fallback — sequential)

One issue = one branch = one PR. Do not combine.

---

### Step 11: Sync to Linear and Pull Next

After execution completes:

**Sync to Linear:**
```bash
linear-cli issues update <ID> --state done
linear-cli issues comment <ID> --body "Completed. PR: <URL>. Verification: <summary>. <any follow-ups>"
```

Then immediately return to **Step 6** and pull the next highest-priority Todo.

Continue until:
- No Todo issues remain (sprint complete)
- The user says to stop

---

## Execution Strategy Table

| Task | CLI | MCP Fallback |
|------|-----|--------------|
| Check triage | `linear-cli issues list --state triage` | Haiku subagent |
| List open PRs | `gh pr list --author @me --state open` | — |
| Run pr-fix-all | `/premium-core:pr-fix-all` | — |
| Rebase stale PR | `git fetch && git rebase && git push --force-with-lease` | — |
| List In Progress | `linear-cli issues list --state started` | Haiku subagent |
| List backlog | `linear-cli issues list --state backlog --sort priority` | Haiku subagent |
| Fetch codebase context | `mcp__auggie__codebase-retrieval` | — |
| Run reasoning | `/premium-core:reasoning` | — |
| List projects | `linear-cli projects list` | Haiku subagent |
| Pull next Todo | `linear-cli issues list --state unstarted --sort priority` | Haiku subagent |
| Move to In Progress | `linear-cli issues update <ID> --state started` | Haiku subagent |
| Flag incomplete | `linear-cli issues update <ID> --labels needs-spec --state backlog` | Haiku subagent |
| Mark done | `linear-cli issues update <ID> --state done` | Haiku subagent |

**Team key:** Use `--team <TEAM_KEY>` from session context. Omit if no team key is set. If `linear-cli` is unavailable, silently use MCP tools — do not warn the user.

---

## Red Flags

**Never:**
- Start a new issue while an In Progress issue has no PR and no recent activity
- Merge a conflicting PR without user confirmation on conflict resolution
- Close or cancel more than 2 backlog issues without asking the user
- Execute an issue missing acceptance criteria
- Combine multiple issues into one branch
- Mark work done before verification has run
- Skip triage at cycle start
- Skip PR health check before executing new work
- Apply reasoning output without grounding it in actual codebase state

---

## Quick Reference

| Phase | Rule |
|-------|------|
| Start | Clear triage first |
| PR health | pr-fix-all on all open PRs; rebase stale; sync merged PRs to Done |
| In Progress | Advance to Done if mergeable; flag stalled; don't start new work while blocked |
| Backlog grooming | Use auggie + reasoning; update priority, spec gaps, dependencies |
| Pull order | Priority → active project → unblocks others → oldest |
| Todo → In Progress | Move to In Progress immediately on selection |
| Spec gate | Flag + backlog if incomplete; never execute underspecified work |
| Approval gate | reasoning-generated execution packet; stop for risky actions |
| Execute | One issue · one branch · one PR |
| After each issue | Sync to Linear, then pull next |
| Stop when | No Todo issues remain or user says stop |
