---
name: linear-cycle
description: Use when the user wants to work through multiple Linear issues in sequence. Full lifecycle - closes in-progress work, heals open PRs, grooms backlog, then pulls and executes the next Todo. Uses reasoning to decide what matters most at each step.
---

# Linear Cycle

Full sprint lifecycle loop. Before starting new work, close what's already in flight: check In Progress issues, heal open PRs, groom the backlog with reasoning, then pull the highest-priority Todo, execute it, and sync back. Never start new work while stale PRs or unresolved In Progress issues are blocking the queue.

**Announce at start:** "I'm using the linear-cycle skill to run a full sprint lifecycle."

**Operator model:** See `references/approval-bounded-operator.md`. This loop is approval-bounded, not blind autonomy.

**CLI reference:** See `references/linear-cli-reference.md` for verified subcommand syntax, filter patterns, agent flags, lifecycle states, and anti-patterns.

## Agent-Optimized Output Convention

All `linear-*` skill invocations in this skill SHOULD use agent-optimized flags to reduce token consumption:

```bash
# Standard pattern for list commands:
linear-<skill> <args> --output json --compact --fields identifier,title,state.name,priority --no-pager

# Standard pattern for mutations:
linear-<skill> <args> --quiet --no-pager
```

Use `--fields` to select only the fields you need. Use `--compact` for dense JSON. Use `--quiet` to suppress decorative output on writes.

When presenting results to the user, format them into readable tables — the JSON output is for your consumption, not theirs.

## Thinking-Graph Integration

The cycle uses thinking-graph tools (`think`, `relate`, `learn`, `recall`, `recommend-skills`) to build durable knowledge across cycles. This is NOT optional decoration — it enables pattern recognition across sprints.

**When to use each tool:**

| Tool | When | Example |
|------|------|---------|
| `recall` | Start of cycle — check for prior cycle knowledge | `recall({ query: "sprint cycle", crossProject: true })` |
| `think` | Key observations during the cycle | Sprint status snapshot, stalled issue patterns, grooming decisions |
| `relate` | Connect observations | Link a stalled issue to a recurring pattern; link a grooming decision to velocity data |
| `learn` | End of each issue + end of cycle | Patterns discovered, velocity insights, recurring blockers |
| `recommend-skills` | When an issue's domain is unfamiliar | `recommend-skills({ area: "security" })` before executing a security-related issue |

**Minimum thinking-graph usage per cycle:**
1. `recall` at cycle start (Step 0)
2. `think` after sprint status (Step 0) — snapshot the sprint state
3. `think` after backlog grooming (Step 4) — record grooming decisions
4. `recommend-skills` before executing each issue (Step 9) — find relevant domain skills
5. `learn` after each issue completes (Step 11) — record patterns
6. `learn` at cycle end — record velocity/throughput insight

## The Loop

```dot
digraph cycle {
    rankdir=TB;

    "0. Sprint Status" [shape=box];
    "1. Clear Triage" [shape=box];
    "Triage empty?" [shape=diamond];
    "Invoke npx skills use Finesssee/linear-cli@linear-triage" [shape=box];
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
    "Sprint complete + carry-over" [shape=box style=filled fillcolor=lightgreen];
    "7. Spec Check" [shape=diamond];
    "Flag + skip" [shape=box];
    "8. Size Check" [shape=diamond];
    "Decompose via brainstorming" [shape=box];
    "9. Reasoning: approval gate" [shape=box];
    "10. Execute issue" [shape=box];
    "11. Sync to Linear + pull next" [shape=box];

    "0. Sprint Status" -> "1. Clear Triage";
    "1. Clear Triage" -> "Triage empty?";
    "Triage empty?" -> "2. PR Health Check" [label="yes"];
    "Triage empty?" -> "Invoke npx skills use Finesssee/linear-cli@linear-triage" [label="no"];
    "Invoke npx skills use Finesssee/linear-cli@linear-triage" -> "2. PR Health Check";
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
    "Any Todo issues?" -> "Sprint complete + carry-over" [label="no"];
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

### Step 0: Sprint Status

Orient before acting. First, recall prior cycle knowledge:

```
recall({ query: "sprint cycle velocity blockers", crossProject: false })
```

Then show the current sprint state:

```bash
# Sprint overview — completion %, days remaining, issue breakdown
linear-cli sprint status --team <TEAM_KEY> --no-pager

# Burndown chart (visual progress)
linear-cli sprint burndown --team <TEAM_KEY> --no-pager

# Check for unread notifications (time-sensitive items)
linear-notifications count --no-pager
```

If notifications count > 0:
```bash
linear-notifications list --output json --compact --fields id,type,issue.identifier,issue.title --no-pager --limit 10
```

Review notifications for anything that should change priorities. Mark as read:
```bash
linear-notifications read-all --no-pager
```

Record the sprint snapshot in thinking-graph:

```
think({
  thought: "Sprint status: <completion%>, <days remaining>, <N issues in progress>, <M in todo>. Velocity trend: <from recall>.",
  type: "code_fact",
  thoughtNumber: 1,
  totalThoughts: 5,
  nextThoughtNeeded: true
})
```

Present a brief sprint summary to the user before proceeding.

---

### Step 1: Clear Triage

Check the team's triage queue using the dedicated triage command:

```bash
linear-cli triage list --team <TEAM_KEY> --output json --compact --fields identifier,title,creator.name,createdAt --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to check triage via MCP tools.

If items exist, invoke **`npx skills use Finesssee/linear-cli@linear-triage`** before continuing. The cycle does not proceed past triage until the queue is empty.

---

### Step 2: PR Health Check

Audit all open PRs before touching any code. This prevents stale branches from silently blocking merges.

**2a. List open PRs:**
```bash
gh pr list --author @me --state open --json number,title,headRefName,baseRefName,mergeable,reviewDecision,statusCheckRollup
```

**2b. Sync existing Graphite stacks (if gt available):**

Before pr-fix-all, ensure any existing gt stacks are rebased onto current main:
```bash
if which gt > /dev/null 2>&1; then
  gt sync   # fetches trunk + restacks all stack branches
fi
```

If `gt sync` surfaces conflicts, resolve them, then `gt continue`. Re-submit the stack after sync: `gt submit --stack --no-interactive --no-edit`.

**2c. Run pr-fix-all to heal CI failures and review feedback:**

Invoke **`npx skills use feeling-mindful/feeling-mindful-plugins@pr-fix-all`** — this resolves lint failures, test failures, and review comments across all open PRs.

**2d. Rebase stale PRs:**

For each PR that is behind its base branch (mergeable = "CONFLICTING" or base has advanced):
```bash
gh pr checkout <NUMBER>
git fetch origin
git rebase origin/<BASE_BRANCH>
git push --force-with-lease
```

If a rebase has non-trivial conflicts (more than whitespace/minor), do not force-resolve — flag the PR in Linear with a comment explaining the conflict and skip it. Notify the user.

**2e. Mark Linear issues for merged PRs:**

For any PR that is already merged but its Linear issue is still In Progress:
```bash
# Auto-detect issue from the PR's branch name
linear-workflow context --output json --compact
# If detected, mark done
linear-cli done --quiet --no-pager
```

If `context` doesn't detect the issue (branch naming mismatch), fall back to `linear-cli issues update <ID> --state done --quiet`.

---

### Step 3: Advance In-Progress Issues

Check all issues currently in **In Progress** state. Do not start new work while existing work is stalled.

```bash
linear-cli issues list --team <TEAM_KEY> --state started --output json --compact --fields identifier,title,assignee.name,updatedAt,priority --no-pager --limit 20
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

For each In Progress issue, check activity history to assess staleness:

```bash
linear-history issue <ID> --output json --compact --limit 5 --no-pager
```

Also check for blocking relationships:

```bash
linear-relations list <ID> --output json --compact --no-pager
```

| Situation | Action |
|-----------|--------|
| PR merged and tests pass | `linear-cli done` (if on branch) or `linear-cli issues update <ID> --state done --quiet`; add sync comment |
| PR open, CI passing, approved | Merge the PR; move to **Done** |
| PR open, has review feedback (changes requested) | Invoke **`npx skills use Finesssee/linear-cli@receiving-code-review`** to process the feedback, apply fixes, then re-check |
| PR open, CI failing | Already handled in Step 2 via pr-fix-all |
| PR open, awaiting review | Leave In Progress; note it; continue |
| No PR exists (expected to have one) | Flag with `needs-pr` label; add comment; leave In Progress |
| Stalled >2 days (confirmed via `history`) | Flag with `stalled` label; add comment asking for unblock info; move to **Backlog** |
| Blocked by another issue (confirmed via `relations`) | Record blocker; leave In Progress; skip |

After advancing all In Progress issues, summarize what moved to Done and what remains In Progress.

---

### Step 4: Groom Backlog

Use **`npx skills use feeling-mindful/feeling-mindful-plugins@reasoning`** combined with **auggie MCP** to groom the backlog before pulling new work. This ensures the queue reflects current context.

**4a. Fetch backlog issues:**
```bash
linear-cli issues list --team <TEAM_KEY> --state backlog --sort priority --output json --compact --fields identifier,title,priority,labels,description,updatedAt --no-pager --limit 30
```

**4b. Fetch codebase context via auggie:**

Dispatch a Haiku subagent to use `mcp__auggie__codebase-retrieval` to pull relevant context for the top backlog issues — architecture patterns, recent changes, known dependencies. This enriches the reasoning step.

**4c. Run reasoning over backlog:**

Invoke **`npx skills use feeling-mindful/feeling-mindful-plugins@reasoning`** with the following inputs:
- Current backlog issues (title, priority, labels, description)
- Codebase context from auggie
- Active projects list
- What just completed in Steps 2 and 3
- Sprint velocity (from Step 0) to calibrate pull rate

Ask reasoning to produce:
1. **Reprioritization suggestions** — issues whose priority should change given current context
2. **Spec gaps** — backlog issues likely to fail the spec check in Step 7; pre-flag them now
3. **Dependency ordering** — which backlog issues block others and should be pulled first
4. **Obsolete issues** — issues no longer relevant given recent completions

**4d. Apply grooming changes:**

For each reasoning output, apply changes via CLI:
- Update priority: `linear-cli issues update <ID> --priority <N> --quiet`
- Add labels: `linear-cli issues update <ID> --labels needs-spec --quiet`
- Bulk label multiple issues: `linear-bulk label --add needs-spec <ID1> <ID2> <ID3>`
- Bulk state change: `linear-bulk update-state --state backlog <ID1> <ID2>`
- Add short factual comments: `linear-cli issues comment <ID> --body "Grooming: <reason>"`
- Close or cancel obsolete issues (ask user first if more than 2)

---

### Step 5: Review Active Projects

List active Linear projects with progress metrics to inform priority:

```bash
linear-cli projects list --output json --compact --fields id,name,state,progress --no-pager
```

For in-progress projects, get metrics:
```bash
linear-metrics project <PROJECT_ID> --no-pager
```

Note which projects are In Progress vs planned. Issues in active, in-progress projects get a priority boost when there is a tie at the same priority level.

---

### Step 6: Pull Next Todo

Get the highest-priority **Todo** issue, informed by project context and reasoning output from Step 4:

```bash
linear-cli issues list --team <TEAM_KEY> --state unstarted --sort priority --output json --compact --fields identifier,title,priority,labels,project.name,description --no-pager --limit 10
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

**Selection order:**
1. Urgent (1) → High (2) → Medium (3) → Low (4)
2. Within same priority: in-progress project issues first
3. Within same priority + project: issues that unblock others first (check with `relations list`)
4. Otherwise: oldest first

**Graphite stack detection (auto-trigger):** If `gt` is available (`which gt`), invoke **`npx skills use Finesssee/linear-cli@graphite-workflow`** detect-stack on the selected issue before moving it to In Progress. This checks `linear-relations list <ID>` for a blocking chain in Todo state and presents it as a stack proposal. If the user confirms, pull ALL chain issues to In Progress as a batch. If declined or gt unavailable, proceed with single-issue flow.

**Move to In Progress immediately upon selection:**
```bash
linear-cli issues update <ID> --state started --quiet --no-pager
# (If stack confirmed above, repeat for all stack issue IDs)
```

If no Todo issues remain, the sprint cycle is complete — go to **Sprint Complete**.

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
1. `linear-cli issues update <ID> --labels needs-spec --state backlog --quiet`
2. `linear-cli issues comment <ID> --body "Flagged during cycle — missing [element]. Needs spec before execution."`
3. Announce: *"ONE-42 is missing acceptance criteria — flagged, moved to backlog. Pulling next issue."*
4. Return to Step 6

---

### Step 8: Size Check

Assess whether the issue is right-sized (single branch, single PR, clear scope).

**If too large:**
1. Invoke **`npx skills use Finesssee/linear-cli@brainstorming`** to design the decomposition
2. Create sub-issues via **`npx skills use Finesssee/linear-cli@linear-cowork`**
3. Set parent relationship: `linear-relations parent <SUB_ID> <PARENT_ID>` for each sub-issue
4. Update parent issue to reference sub-issues; move parent to Backlog
5. Return to Step 6 — sub-issues are now in the queue

---

### Step 9: Reasoning — Approval Gate

Before handing off to execution, invoke **`npx skills use feeling-mindful/feeling-mindful-plugins@reasoning`** with:
- The selected issue (full description + acceptance criteria)
- Current codebase context from auggie (fetch if not already fresh from Step 4)
- Active projects and any related in-progress work
- Recent completions from this cycle

Before reasoning, check for specialized skills that match the issue's domain:

```
recommend-skills({ query: "<issue domain keywords>" })
recommend-skills({ area: "<issue label category>" })
```

If a relevant skill is found (e.g., `axiom:accessibility-auditor` for an accessibility issue, `security-review` for a security fix), note it in the execution packet as an additional verification step.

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

**10a. Create issue branch:**

If Graphite stack was confirmed in Step 6 (gt available + chain detected):
```
# Use graphite-workflow for stack branch creation (one gt create per issue in order)
# See npx skills use Finesssee/linear-cli@graphite-workflow Step 2
mcp__graphite__run_gt_cmd(args: ["create", "-m", "<title> (<ID>)", "<ID>/<slug>"], ...)
```

Otherwise (single-issue or gt unavailable):
```bash
linear-git checkout <ID>
```

This creates and checks out a branch named after the issue (e.g., `feat/scw-123-fix-login`). If a branch already exists, it checks it out.

**10b. Hand off to execution skill:**
- **`npx skills use Finesssee/linear-cli@subagent-driven-development`** (preferred — parallel subagents)
- **`npx skills use Finesssee/linear-cli@executing-plans`** (fallback — sequential)

One issue = one branch = one PR. Do not combine.

**10c. Create PR linked to issue:**

If using Graphite stack:
```
mcp__graphite__run_gt_cmd(args: ["submit", "--stack", "--no-interactive", "--no-edit"], ...)
```

Otherwise:
```bash
linear-pr <ID> --draft
```

This creates a GitHub PR with the Linear issue linked in the description. Use `--draft` initially; remove draft status after verification passes.

---

### Step 11: Verify, Sync to Linear, and Pull Next

**11a. Verification gate** — invoke **`npx skills use Finesssee/linear-cli@verification-before-completion`** before claiming the issue is done. This enforces the iron law: no completion claims without fresh verification evidence. Run the project's test suite, check the build, and confirm acceptance criteria are met with actual output.

If verification fails, do NOT mark done — return to Step 10 to fix the issue.

**11b. Sync to Linear:**
```bash
# If on the issue's branch (preferred — auto-detects issue ID):
linear-cli done --quiet

# Add completion comment:
linear-cli issues comment <ID> --body "Completed. PR: <URL>. Verification: <summary>. <any follow-ups>"
```

If not on the issue's branch, fall back to:
```bash
linear-cli issues update <ID> --state done --quiet
```

Record what was learned from this issue:

```
learn({
  content: "<what was learned — patterns, gotchas, approach that worked>",
  type: "insight",  // or "pattern" if it's a reusable approach
  relates: [
    { type: "addresses", targetId: "<issue detection nodeId if recorded>" }
  ]
})
```

Then immediately return to **Step 6** and pull the next highest-priority Todo.

Continue until:
- No Todo issues remain (sprint complete)
- The user says to stop

---

### Sprint Complete

When no Todo issues remain:

**1. Carry over incomplete work:**
```bash
# Show what's still in progress in the current cycle
linear-cli sprint status --team <TEAM_KEY> --no-pager

# Offer to carry over incomplete issues to next cycle
linear-cli sprint carry-over --team <TEAM_KEY> --no-pager
```

Ask the user before running carry-over — some issues may need to be re-scoped or canceled instead.

**2. Post project status updates:**

For each active project that had issues completed this cycle:
```bash
linear-project-updates create "<PROJECT_NAME>" --body "Sprint cycle complete. Completed: <list>. Remaining: <list>. Next: <priorities>." --no-pager
```

**3. Show velocity:**
```bash
linear-cli sprint velocity --team <TEAM_KEY> --count 4 --no-pager
```

**4. Record cycle learnings in thinking-graph:**

```
learn({
  content: "Sprint cycle completed. Velocity: <N issues/cycle>. Patterns: <recurring blockers, common root causes>. Issues completed: <list>. Carried over: <list>.",
  type: "pattern",
  relates: [
    { type: "refines", targetId: "?sprint velocity" }
  ]
})
```

Present a final summary to the user.

---

## Execution Strategy Table

| Task | CLI | MCP Fallback |
|------|-----|--------------|
| Sprint status | `linear-cli sprint status --team <KEY>` | — |
| Sprint burndown | `linear-cli sprint burndown --team <KEY>` | — |
| Check notifications | `linear-notifications list` | — |
| Check triage | `linear-cli triage list --team <KEY>` | Haiku subagent |
| List open PRs | `gh pr list --author @me --state open` | — |
| Run pr-fix-all | `npx skills use feeling-mindful/feeling-mindful-plugins@pr-fix-all` | — |
| Rebase stale PR | `git fetch && git rebase && git push --force-with-lease` | — |
| Detect issue from branch | `linear-workflow context --output json` | — |
| Mark branch issue done | `linear-cli done` | `linear-cli issues update <ID> --state done` |
| List In Progress | `linear-cli issues list --state started` | Haiku subagent |
| Check issue activity | `linear-history issue <ID>` | — |
| Check blockers | `linear-relations list <ID>` | — |
| List backlog | `linear-cli issues list --state backlog --sort priority` | Haiku subagent |
| Fetch codebase context | `mcp__auggie__codebase-retrieval` | — |
| Run reasoning | `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` | — |
| List projects | `linear-cli projects list` | Haiku subagent |
| Project metrics | `linear-metrics project <ID>` | — |
| Pull next Todo | `linear-cli issues list --state unstarted --sort priority` | Haiku subagent |
| Move to In Progress | `linear-cli issues update <ID> --state started` | Haiku subagent |
| Sync gt stacks | `gt sync` (if gt available) | — |
| Detect Linear stack | `npx skills use Finesssee/linear-cli@graphite-workflow` Step 1 | — |
| Create stack branch | `mcp__graphite__run_gt_cmd(["create", ...])` | `linear-git checkout <ID>` |
| Submit stack PRs | `mcp__graphite__run_gt_cmd(["submit", "--stack", "--no-interactive", "--no-edit"])` | `linear-pr <ID> --draft` |
| Create issue branch (no stack) | `linear-git checkout <ID>` | `git checkout -b` |
| Create PR from issue (no stack) | `linear-pr <ID> --draft` | `gh pr create` |
| Flag incomplete | `linear-cli issues update <ID> --labels needs-spec --state backlog` | Haiku subagent |
| Set parent relation | `linear-relations parent <SUB> <PARENT>` | Haiku subagent |
| Bulk label | `linear-bulk label --add <LABEL> <ID1> <ID2>` | — |
| Bulk state change | `linear-bulk update-state --state <STATE> <ID1> <ID2>` | — |
| Mark done | `linear-cli done` or `linear-cli issues update <ID> --state done` | Haiku subagent |
| Add comment | `linear-cli issues comment <ID> --body "..."` | Haiku subagent |
| Sprint carry-over | `linear-cli sprint carry-over --team <KEY>` | — |
| Project status update | `linear-project-updates create "<NAME>" --body "..."` | Haiku subagent |
| Sprint velocity | `linear-cli sprint velocity --team <KEY>` | — |

**Team key:** Use `--team <TEAM_KEY>` from session context. Omit if no team key is set. If `linear-cli` fails, silently use MCP tools — do not warn the user.

**Agent output:** Always use `--output json --compact --fields <relevant>` for list commands. Use `--quiet` for mutations. Format results for the user — don't show raw JSON.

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
- Run `sprint carry-over` without user confirmation

---

## Quick Reference

| Phase | Rule |
|-------|------|
| Orient | Sprint status + burndown + notifications first |
| Start | Clear triage first |
| PR health | pr-fix-all on all open PRs; rebase stale; sync merged PRs to Done via `linear-cli done` |
| In Progress | Advance to Done if mergeable; use `history` to detect stalls; use `relations` for blockers |
| Backlog grooming | Use auggie + reasoning; `bulk` for batch changes; update priority, spec gaps, dependencies |
| Pull order | Priority → active project → unblocks others → oldest |
| Todo → In Progress | Move to In Progress immediately on selection |
| Branch creation | `linear-git checkout <ID>` for consistent branch naming |
| PR creation | `linear-pr <ID> --draft` for Linear-linked PRs |
| Spec gate | Flag + backlog if incomplete; never execute underspecified work |
| Approval gate | reasoning-generated execution packet; stop for risky actions |
| Execute | One issue · one branch · one PR |
| After each issue | `linear-cli done` + comment, then pull next |
| Sprint end | Carry-over incomplete, post project updates, show velocity |
| Stop when | No Todo issues remain or user says stop |
