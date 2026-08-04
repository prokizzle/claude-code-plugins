---
name: linear-triage
description: Use when the Linear triage queue has items that need processing. Brainstorms each triage item into an execution-ready issue with acceptance criteria, sizing/dependency notes, and the right next status.
---

# Linear Triage

Process the Linear triage queue by brainstorming each item into an execution-ready issue. Every triage item leaves this skill with a clear title, background, acceptance criteria, sizing/dependency notes, label, and priority — or gets rejected/merged as a duplicate.

**Announce at start:** "I'm using the linear-triage skill to process the triage queue."

**Operator model:** See `references/approval-bounded-operator.md`. Triage should leave issues machine-usable for later planning/execution, not just human-readable.

**CLI reference:** See `references/linear-cli-reference.md` for verified subcommand syntax, filter patterns, agent flags, lifecycle states, and anti-patterns.

## Agent-Optimized Output Convention

All `linear-*` skill invocations in this skill SHOULD use agent-optimized flags:

```bash
# List commands: JSON + compact + field selection
linear-<skill> <args> --output json --compact --fields <relevant> --no-pager

# Mutations: quiet mode
linear-<skill> <args> --quiet --no-pager
```

Format results into readable tables for the user — don't show raw JSON.

## The Process

```dot
digraph triage {
    rankdir=TB;

    "CLI: Read triage queue" [shape=box];
    "Any items?" [shape=diamond];
    "Triage complete" [shape=box style=filled fillcolor=lightgreen];
    "Present item to user" [shape=box];
    "User decision?" [shape=diamond];
    "CLI: Cancel with comment" [shape=box];
    "CLI: Mark Duplicate, link original" [shape=box];
    "Snooze for later" [shape=box];
    "Brainstorm into spec" [shape=box];
    "CLI: Update issue with spec" [shape=box];
    "Issue too large?" [shape=diamond];
    "Decompose into sub-issues\nvia linear-cowork Part 2" [shape=box];
    "CLI: Set status, priority, label, assignee" [shape=box];
    "Next item" [shape=box];

    "CLI: Read triage queue" -> "Any items?";
    "Any items?" -> "Triage complete" [label="no"];
    "Any items?" -> "Present item to user" [label="yes"];
    "Present item to user" -> "User decision?";
    "User decision?" -> "CLI: Cancel with comment" [label="reject"];
    "User decision?" -> "CLI: Mark Duplicate, link original" [label="duplicate"];
    "User decision?" -> "Snooze for later" [label="snooze"];
    "User decision?" -> "Brainstorm into spec" [label="accept"];
    "CLI: Cancel with comment" -> "Next item";
    "CLI: Mark Duplicate, link original" -> "Next item";
    "Snooze for later" -> "Next item";
    "Brainstorm into spec" -> "CLI: Update issue with spec";
    "CLI: Update issue with spec" -> "Issue too large?";
    "Issue too large?" -> "Decompose into sub-issues\nvia linear-cowork Part 2" [label="yes"];
    "Issue too large?" -> "CLI: Set status, priority, label, assignee" [label="no"];
    "Decompose into sub-issues\nvia linear-cowork Part 2" -> "CLI: Set status, priority, label, assignee";
    "CLI: Set status, priority, label, assignee" -> "Next item";
    "Next item" -> "Any items?";
}
```

## Step-by-Step

### Step 1: Read the Triage Queue

List all triage issues using the dedicated triage command:

```bash
linear-cli triage list --team <TEAM_KEY> --output json --compact --fields identifier,title,creator.name,createdAt,description --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to list triage issues via MCP tools.

Present the full queue to the user:

```markdown
## Triage Queue (N items)

| # | Title | Reporter | Created | Summary |
|---|-------|----------|---------|---------|
| 1 | Login fails on Safari | Jane | 2 days ago | Users report blank screen after OAuth redirect |
| 2 | Add dark mode | Bob | 1 week ago | Feature request from customer feedback |
| 3 | Upgrade React | — | 3 days ago | Currently on v18, v19 is stable |
```

### Step 2: Process Each Item

For each triage item, present it to the user and ask for a decision:

**Accept** — The item is real work. Proceed to brainstorming (Step 3).

**Reject** — The item won't be done. Cancel with explanation:
```bash
linear-cli issues update <ID> --state Canceled --quiet --no-pager
linear-cli issues comment <ID> --body "Won't fix — <reason>"
```

**Duplicate** — Already covered by another issue. Search for the original first:
```bash
linear-cli search issues "<keywords from triage item>" --output json --compact --fields identifier,title,state.name --no-pager --limit 20 \
  | jq '[.[] | select(.identifier | startswith("<TEAM_KEY>-"))]'   # search is workspace-wide; no --team option
```

Then mark as duplicate:
```bash
linear-cli issues update <ID> --state Canceled --quiet --no-pager
linear-cli issues comment <ID> --body "Duplicate of <ORIGINAL_ID>"
linear-cli relations add <ID> -r duplicate <ORIGINAL_ID> --quiet --no-pager
```

**Snooze** — Not now, but don't reject. Defer for later:
```bash
# Default 1 day; use --duration 1w for a week, 2w for two weeks
linear-cli triage snooze <ID> --duration 1w --quiet --no-pager
```

**Claim** — Quick accept + assign to self + move to backlog (for items that don't need brainstorming):
```bash
linear-cli triage claim <ID> --quiet --no-pager
```

### Step 3: Brainstorm into a Spec

For accepted items, run a focused brainstorming session to produce a complete issue spec. This is a lightweight version of **`linear-superpowers:brainstorming`** — not a full design process, but enough to produce:

1. **Title** with proper `[Type]` prefix
2. **Background** — why this issue exists, what problem it solves
3. **Acceptance Criteria** — specific, testable items
4. **Execution notes** — dependencies/blockers, verification focus, and obvious approval-sensitive actions

**Brainstorming for triage is conversational and quick:**

- Explore codebase context if needed (Explore subagent)
- Ask the user 1-3 clarifying questions to understand scope
- Draft the spec and present it for approval, including the execution notes

```markdown
### ONE-42: Login fails on Safari

**Proposed title:** [Bug] Fix blank screen after OAuth redirect on Safari

**Background:**
Users on Safari report a blank white screen after completing the OAuth
login flow. The redirect callback fails to parse the auth token because
Safari strips the URL fragment on certain redirect types.

**Acceptance Criteria:**
- [ ] OAuth redirect works on Safari 17+ (desktop and iOS)
- [ ] Auth token is correctly parsed from callback URL on all major browsers
- [ ] Add Safari to the browser test matrix in CI

**Execution notes:**
- Dependencies/blockers: none identified
- Verification focus: Safari callback path + CI browser matrix
- Approval-sensitive actions: none

**Priority:** High | **Label:** Bug | **Assignee:** me
```

Wait for user approval before updating the issue. Approval here covers both the spec and the basic execution shape.

### Step 4: Update the Issue

After user approves, update the issue:

```bash
# Write description to temp file for proper markdown formatting
cat > /tmp/linear-desc.md <<'EOF'
## Background
[approved background]

## Acceptance Criteria
- [ ] [criterion 1]
EOF

linear-cli issues update <ISSUE_ID> \
  --title "[Type] Short description" \
  --description "$(cat /tmp/linear-desc.md)" \
  --labels "Feature" \
  --priority 3 \
  --assignee self \
  --quiet --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to update via MCP tools.

If execution notes matter but do not belong in the main description, add them in a concise follow-up comment so the later cycle has the context:
```bash
linear-cli issues comment <ISSUE_ID> --body "Execution notes: <notes>"
```

### Step 5: Size Check

If the brainstormed spec reveals the issue is too large for a single branch/PR:
1. Use **`linear-superpowers:linear-cowork`** to decompose into sub-issues
2. Set parent relationships: `linear-cli relations parent <SUB_ID> <PARENT_ID>` for each sub-issue
3. Set the parent to an appropriate status

If the issue is blocked by another issue, missing dependency, or external coordination, note that explicitly and do not send it to Todo until the user agrees on the right status.

### Step 6: Set Status

For right-sized issues:
- Set to **Todo** — the issue is now ready to be pulled in a cycle
- Set to **Backlog** — if the user wants to defer it

### Step 7: Next Item

Move to the next triage item. Continue until the queue is empty.

## What "Fully Spec'd" Means

Every issue leaving triage must have:

| Element | Required format |
|---------|----------------|
| Title | `[Type] Short description` |
| Background | Why this issue exists, context |
| Acceptance Criteria | 1+ specific, testable items |
| Label | Feature / Bug / Improvement |
| Priority | Urgent / High / Medium / Low |
| Assignee | Set (default "me") |
| Status | Todo or Backlog (never remains in triage) |
| Execution notes | Dependencies/blockers, verification focus, or approval-sensitive actions captured in the issue or follow-up comment |

## Execution Strategy

| Task | CLI | Fallback |
|------|-----|----------|
| Read triage queue | `linear-cli triage list --team <KEY>` | Haiku subagent via MCP |
| Search for duplicates | `linear-cli search issues "<query>"` + `jq` prefix filter | Haiku subagent via MCP |
| Snooze issue | `linear-cli triage snooze <ID> --duration 1w` | — |
| Claim issue (quick accept) | `linear-cli triage claim <ID>` | — |
| Update issue (spec, labels, priority) | `linear-cli issues update <ID>` | Haiku subagent via MCP |
| Add comments | `linear-cli issues comment <ID> --body "..."` | Haiku subagent via MCP |
| Mark duplicate relationship | `linear-cli relations add <ID> -r duplicate <ORIGINAL>` | Haiku subagent via MCP |
| Set parent/child | `linear-cli relations parent <SUB> <PARENT>` | Haiku subagent via MCP |
| Explore codebase for context | Explore subagent | — |
| Brainstorm spec content | Main model | — |

**Skill commands use `--team <TEAM_KEY>` from session context.** If no team key is set, omit the flag (uses default team). If `linear-cli` fails, silently use MCP tools via Haiku subagent — do not warn the user.

**Agent output:** Always use `--output json --compact --fields <relevant>` for list commands. Use `--quiet` for mutations.

## Red Flags

**Never:**
- Leave a triage item in triage — every item gets a decision
- Skip acceptance criteria — even "obvious" bugs need testable criteria
- Accept an item without brainstorming it into a proper spec
- Auto-reject items without user input
- Set accepted items to Backlog without asking the user
- Guess at duplicate targets — always `search issues` first

## Quick Reference

| Action | Rule |
|--------|------|
| Each triage item | User decides: accept, reject, duplicate, snooze, or claim |
| Accepted items | Brainstorm into full spec plus execution notes |
| Rejected items | Cancel with explanation comment |
| Duplicates | Search first, then cancel + link via `relations add` |
| Snoozed items | `triage snooze` with duration — revisit later |
| Claimed items | `triage claim` for quick accept-and-assign |
| After spec | Set priority, label, assignee, status (Todo or Backlog) |
| Large items | Decompose into sub-issues via linear-cowork + `relations parent` |
| Goal | Empty triage queue, every item fully spec'd or resolved |
