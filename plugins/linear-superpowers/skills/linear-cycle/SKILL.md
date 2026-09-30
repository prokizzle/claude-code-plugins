---
name: linear-cycle
description: Use when the user wants to work through multiple Linear issues in sequence, or wants a cycle planned, issues spec'd, or issues estimated. Full lifecycle - plans and fills the active cycle from velocity-derived capacity, closes in-progress work, heals open PRs, grooms backlog, then pulls and executes the next actionable Todo. Promotes Backlog into Todo when nothing is actionable, writes missing acceptance criteria from codebase evidence, and estimates or decomposes unsized issues. Uses reasoning to decide what matters most at each step.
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
    "0.5 Cycle Plan" [shape=box];
    "Active cycle?" [shape=diamond];
    "Create cycle (approval)" [shape=box];
    "Cycle underfilled?" [shape=diamond];
    "Fill cycle to capacity (approval)" [shape=box];
    "1. Clear Triage" [shape=box];
    "Triage empty?" [shape=diamond];
    "Invoke `linear-superpowers:linear-triage`" [shape=box];
    "2. PR Health Check" [shape=box];
    "PRs need fix?" [shape=diamond];
    "Run pr-fix-all + rebase stale PRs" [shape=box];
    "3. Advance In-Progress" [shape=box];
    "In-Progress issues?" [shape=diamond];
    "Mark done / complete integration" [shape=box];
    "4. Groom Backlog (reasoning + auggie)" [shape=box];
    "5. Review Active Projects" [shape=box];
    "6. Pull Next Todo" [shape=box];
    "Any actionable Todo?" [shape=diamond];
    "Promote Backlog -> Todo" [shape=box];
    "Any promotable Backlog?" [shape=diamond];
    "Sprint complete + carry-over" [shape=box style=filled fillcolor=lightgreen];
    "7. Spec Check" [shape=diamond];
    "Write spec (approval)" [shape=box];
    "Set estimate" [shape=box];
    "Flag + skip" [shape=box];
    "8. Size Check" [shape=diamond];
    "Decompose via brainstorming" [shape=box];
    "9. Reasoning: approval gate" [shape=box];
    "10. Execute issue" [shape=box];
    "11. Sync to Linear + pull next" [shape=box];

    "0. Sprint Status" -> "0.5 Cycle Plan";
    "0.5 Cycle Plan" -> "Active cycle?";
    "Active cycle?" -> "Create cycle (approval)" [label="no"];
    "Create cycle (approval)" -> "Cycle underfilled?";
    "Active cycle?" -> "Cycle underfilled?" [label="yes"];
    "Cycle underfilled?" -> "Fill cycle to capacity (approval)" [label="yes"];
    "Fill cycle to capacity (approval)" -> "1. Clear Triage";
    "Cycle underfilled?" -> "1. Clear Triage" [label="no"];
    "1. Clear Triage" -> "Triage empty?";
    "Triage empty?" -> "2. PR Health Check" [label="yes"];
    "Triage empty?" -> "Invoke `linear-superpowers:linear-triage`" [label="no"];
    "Invoke `linear-superpowers:linear-triage`" -> "2. PR Health Check";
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
    "6. Pull Next Todo" -> "Any actionable Todo?";
    "Any actionable Todo?" -> "Any promotable Backlog?" [label="no"];
    "Any promotable Backlog?" -> "Promote Backlog -> Todo" [label="yes"];
    "Promote Backlog -> Todo" -> "6. Pull Next Todo";
    "Any promotable Backlog?" -> "Sprint complete + carry-over" [label="no"];
    "Any actionable Todo?" -> "7. Spec Check" [label="yes"];
    "7. Spec Check" -> "Write spec (approval)" [label="incomplete"];
    "Write spec (approval)" -> "8. Size Check" [label="drafted"];
    "Write spec (approval)" -> "Flag + skip" [label="needs product decision"];
    "Flag + skip" -> "6. Pull Next Todo";
    "7. Spec Check" -> "8. Size Check" [label="ready"];
    "8. Size Check" -> "Set estimate" [label="unestimated"];
    "Set estimate" -> "9. Reasoning: approval gate";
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
linear-cli notifications count --no-pager
```

If notifications count > 0:
```bash
linear-cli notifications list --output json --compact --fields id,type,issue.identifier,issue.title --no-pager --limit 10
```

Review notifications for anything that should change priorities. Mark as read:
```bash
linear-cli notifications read-all --no-pager
```

Record the sprint snapshot in thinking-graph:

```
think({
  thought: "Sprint status: <completion%>, <days remaining>, <N issues in progress>, <M in todo>. Velocity trend: <from recall>.",
  type: "code_fact",
  thoughtNumber: 1,
  totalThoughts: 6,
  nextThoughtNeeded: true
})
```

Present a brief sprint summary to the user before proceeding.

---

### Step 0.5: Cycle Plan

Velocity, burndown and carry-over all read from the active cycle, so before touching the queue, make
sure a cycle exists and holds work.

```bash
linear-cli cycles current --team <TEAM_KEY> --output json --compact --no-pager
linear-cli sprint plan --team <TEAM_KEY> --output json --compact --fields identifier,title,estimate,state.name --no-pager
```

- `"activeCycle": null` — no cycle running. **Ask before creating one**; never switch a team to
  cycle-based planning unprompted.
- Capacity = mean of the last up-to-4 completed cycles (`sprint velocity`). Fewer than two completed
  cycles means there is no trend — propose a number and let the user set it. Never invent velocity.
- Underfilled = below ~70% of capacity with more than a third of the cycle left. At or over capacity
  is not a reason to pull more in.
- Fill from Todo first, then Backlog, using Step 6's selection order and actionability test.
  Assigning issues to a cycle needs the GraphQL mutation — there is no `--cycle` flag on
  `issues update`.

Filling a cycle changes what the team is committed to: **show the proposed cycle and get approval
before assigning anything.** Record the plan with `think({ type: "decision" })`.

Full commands, the `issueUpdate` mutation and the skip case: `references/cycle-planning.md`.

---

### Step 1: Clear Triage

Check the team's triage queue using the dedicated triage command:

```bash
linear-cli triage list --team <TEAM_KEY> --output json --compact --fields identifier,title,creator.name,createdAt --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to check triage via MCP tools.

If items exist, invoke **`linear-superpowers:linear-triage`** before continuing. The cycle does not proceed past triage until the queue is empty.

---

### Step 2: PR Health Check

Audit all open PRs before touching any code. This prevents stale branches from silently blocking merges.

**2a. List open PRs:**
```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --author @me --state open --json number,title,headRefName,baseRefName,mergeable,reviewDecision,statusCheckRollup
```

**2b. Run pr-fix-all to heal CI failures and review feedback:**

Invoke **`npx skills use feeling-mindful/feeling-mindful-plugins@pr-fix-all`** — this resolves lint failures, test failures, and review comments across all open PRs.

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

For any PR that is already merged but its Linear issue is still In Progress:
```bash
# Auto-detect issue from the PR's branch name
linear-cli context --output json --compact
# If detected, mark done
linear-cli done --quiet --no-pager
```

If `context` doesn't detect the issue (branch naming mismatch), fall back to `linear-cli issues update <ID> --state Done --quiet`.

---

### Step 3: Advance In-Progress Issues

Check all issues currently in **In Progress** state. Do not start new work while existing work is stalled.

```bash
linear-cli issues list --team <TEAM_KEY> --state "In Progress" --output json --compact --fields identifier,title,assignee.name,updatedAt,priority --no-pager --limit 20
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

For each In Progress issue, check activity history to assess staleness:

```bash
linear-cli history issue <ID> --output json --compact --limit 5 --no-pager
```

Also check for blocking relationships:

```bash
linear-cli relations list <ID> --output json --compact --no-pager
```

| Situation | Action |
|-----------|--------|
| PR merged and tests pass | `linear-cli done` (if on branch) or `linear-cli issues update <ID> --state Done --quiet`; add sync comment |
| PR open, CI passing, approved | Merge the PR; move to **Done** |
| PR open, has review feedback (changes requested) | Invoke **`linear-superpowers:receiving-code-review`** to process the feedback, apply fixes, then re-check |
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
linear-cli issues list --team <TEAM_KEY> --state Backlog --sort priority --output json --compact --fields identifier,title,priority,labels,description,updatedAt --no-pager --limit 30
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
- Bulk label multiple issues: `linear-cli bulk label needs-spec --issues "<ID1>,<ID2>,<ID3>"`
- Bulk state change: `linear-cli bulk update-state Backlog --issues "<ID1>,<ID2>"`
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
linear-cli metrics project <PROJECT_ID> --no-pager
```

Note which projects are In Progress vs planned. Issues in active, in-progress projects get a priority boost when there is a tie at the same priority level.

---

### Step 6: Pull Next Todo

Get the highest-priority **Todo** issue, informed by project context and reasoning output from Step 4:

```bash
linear-cli issues list --team <TEAM_KEY> --state Todo --sort priority --output json --compact --fields identifier,title,priority,labels,project.name,description --no-pager --limit 10
```

**MCP fallback:** Dispatch a Haiku subagent via MCP.

**Selection order:**
1. Urgent (1) → High (2) → Medium (3) → Low (4)
2. Within same priority: in-progress project issues first
3. Within same priority + project: issues that unblock others first (check with `relations list`)
4. Otherwise: oldest first

**Actionability test.** A Todo issue counts as actionable only when all four hold:

| Check | How |
|---|---|
| Not blocked | `linear-cli issues relations list <ID> --output json --compact --no-pager` — no `blocked_by` whose blocker is not Done/Canceled |
| Spec'd | Passes Step 7's spec check: has acceptance criteria and a clear scope |
| Not flagged | No `needs-spec`, `blocked`, or `on-hold` label from an earlier pass |
| Free | Unassigned, or assigned to the current user |

"No Todo issues" and "no *actionable* Todo issues" are different states, and the second one is the
common one: a queue full of issues that each failed the spec gate last pass. Treating that as sprint
complete is how a cycle ends early with a full backlog.

**Move to In Progress immediately upon selection:**
```bash
linear-cli issues update <ID> --state "In Progress" --quiet --no-pager
```

**If nothing in Todo is actionable, promote from Backlog** (do not go to Sprint Complete yet):

1. Fetch backlog candidates, already groomed by Step 4:
   ```bash
   linear-cli issues list --team <TEAM_KEY> --state Backlog --sort priority \
     --output json --compact --fields id,identifier,title,priority,estimate,labels,project.name,description --no-pager --limit 30
   ```
2. Apply the same actionability test. Skip anything labeled `needs-spec` — Step 4 flagged it for a
   reason, and promoting it just moves the failure one step later.
3. Rank by the selection order above.
4. Cap the promotion by what is left of cycle capacity (Step 0.5b), and by **3 issues per pass** so
   the queue stays reviewable.
5. Show the user which issues will move and why, then promote:
   ```bash
   linear-cli bulk update-state Todo --issues "<ID1>,<ID2>,<ID3>" --quiet --no-pager
   ```
6. If a cycle is active, assign the promoted issues to it with the `issueUpdate` mutation from
   Step 0.5d — otherwise they are in Todo but outside the cycle, and burndown will not see them.
7. Return to the top of Step 6 and pull normally.

**Promotion is approval-bounded.** It changes what the team is committed to, so it needs the user's
yes — the same gate as filling a cycle in Step 0.5d.

**Only when neither Todo nor Backlog has an actionable issue** is the cycle done — go to
**Sprint Complete**. Report the counts that led there (`N Todo, all blocked or unspec'd; M Backlog,
same`), because that is a grooming signal, not a finished sprint.

---

### Step 7: Spec Check

Required before execution: `[Type] description` title, non-empty background, 1+ testable acceptance
criteria, priority set, 1+ label.

**If incomplete, write the spec — do not reflexively skip.** Read the issue, its comments and
relations, ground it with semantic search, draft only the missing elements, get user approval, then
write it back. `--description` **replaces** the body, so merge with the original.

Then continue to Step 8 with the spec'd issue.

**Flag `needs-spec` + Backlog only when the gap needs a decision you cannot make** — a product or UX
choice with no precedent, two readings that imply different implementations, or a rejected draft. The
comment states the question, not just "missing acceptance criteria".

Commands, the draft table and the merge-safe `--description` pattern: `references/spec-and-size.md`.

---

### Step 8: Size Check

Right-sized = single branch, single PR, clear scope.

Read the team's estimation setting first — there is no CLI flag, and `notUsed` means skip estimating
entirely:

```bash
linear-cli api query 'query($k:String!){teams(filter:{key:{eq:$k}}){nodes{key issueEstimationType issueEstimationAllowZero issueEstimationExtended defaultIssueEstimate}}}' -v k=<TEAM_KEY> --output json --compact
```

- **Unestimated** → size from evidence (files touched, new tests, module boundaries) anchored to
  comparable **Done** issues, then `linear-cli issues update <ID> --estimate <N> --quiet`. An estimate
  that ignores past scores corrupts the capacity figure in Step 0.5b.
- **Too large** → decompose via `linear-superpowers:brainstorming` + `linear-cowork`, estimate and
  spec each sub-issue, assign them to the active cycle, move the parent to Backlog, return to Step 6.

Estimating and decomposing are approval-bounded.

Scales, the comparable-issues query and the full decomposition checklist: `references/spec-and-size.md`.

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

If a relevant skill is found (e.g., `axiom:axiom-accessibility` for an accessibility issue, `security-review` for a security fix), note it in the execution packet as an additional verification step.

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

```bash
linear-cli git checkout <ID>
```

This creates and checks out a branch named after the issue (e.g., `feat/scw-123-fix-login`). If a branch already exists, it checks it out.

**10b. Hand off to execution skill:**
- **`linear-superpowers:subagent-driven-development`** (preferred — parallel subagents)
- **`linear-superpowers:executing-plans`** (fallback — sequential)

One issue = one branch = one PR. Do not combine.

**10c. Create PR linked to issue:**

```bash
linear-cli git pr <ID> --draft
```

This creates a GitHub PR with the Linear issue linked in the description. Use `--draft` initially; remove draft status after verification passes.

---

### Step 11: Verify, Sync to Linear, and Pull Next

**11a. Verification gate** — invoke **`linear-superpowers:verification-before-completion`** before claiming the issue is done. This enforces the iron law: no completion claims without fresh verification evidence. Run the project's test suite, check the build, and confirm acceptance criteria are met with actual output.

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
linear-cli issues update <ID> --state Done --quiet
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
linear-cli project-updates create "<PROJECT_NAME>" --body "Sprint cycle complete. Completed: <list>. Remaining: <list>. Next: <priorities>." --no-pager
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

## Red Flags

**Never:**
- Start a new issue while an In Progress issue has no PR and no recent activity
- Merge a conflicting PR without user confirmation on conflict resolution
- Close or cancel more than 2 backlog issues without asking the user
- Execute an issue missing acceptance criteria
- Flag `needs-spec` without first attempting to draft the spec from the codebase
- Write a spec or estimate onto an issue without user approval
- Pass `--description` without preserving the existing body — the flag replaces, it does not append
- Estimate on a scale the team does not use, or without anchoring to completed comparable issues
- Combine multiple issues into one branch
- Mark work done before verification has run
- Skip triage at cycle start
- Report "sprint complete" while Backlog still holds an actionable issue
- Promote Backlog to Todo, create a cycle, or assign issues to a cycle without user approval
- Promote an issue labeled `needs-spec` — Step 4 flagged it, promotion does not unflag it
- Fill a cycle past capacity, or state a velocity figure not derived from completed cycles
- Skip PR health check before executing new work
- Apply reasoning output without grounding it in actual codebase state
- Run `sprint carry-over` without user confirmation

---

## Quick Reference

| Phase | Rule |
|-------|------|
| Orient | Sprint status + burndown + notifications first |
| Cycle plan | Active cycle must exist and be filled to capacity; capacity = mean of last ≤4 cycles |
| Start | Clear triage first |
| PR health | pr-fix-all on all open PRs; rebase stale; sync merged PRs to Done via `linear-cli done` |
| In Progress | Advance to Done if mergeable; use `history` to detect stalls; use `relations` for blockers |
| Backlog grooming | Use auggie + reasoning; `bulk` for batch changes; update priority, spec gaps, dependencies |
| Actionable | Unblocked + spec'd + unflagged + free; an unactionable queue is not an empty queue |
| Pull order | Priority → active project → unblocks others → oldest |
| Empty Todo | Promote ≤3 actionable Backlog issues (with approval), assign to cycle, then re-pull |
| Todo → In Progress | Move to In Progress immediately on selection |
| Branch creation | `linear-cli git checkout <ID>` for consistent branch naming |
| PR creation | `linear-cli git pr <ID> --draft` for Linear-linked PRs |
| Spec gate | Draft the missing spec from codebase evidence (approval), then continue; flag + backlog only when a product decision is needed |
| Size gate | Read `issueEstimationType` first; estimate from comparable Done issues; decompose over scale top |
| Approval gate | reasoning-generated execution packet; stop for risky actions |
| Execute | One issue · one branch · one PR |
| After each issue | `linear-cli done` + comment, then pull next |
| Sprint end | Carry-over incomplete, post project updates, show velocity |
| Stop when | No actionable Todo AND no promotable Backlog, or user says stop |
