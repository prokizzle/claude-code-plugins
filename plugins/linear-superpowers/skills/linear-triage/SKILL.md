---
name: linear-triage
description: "Use when the Linear triage queue has items that need processing. Brainstorms each triage item into an execution-ready issue with acceptance criteria, sizing/dependency notes, and the right next status."
---

# Linear Triage

Process the Linear triage queue by brainstorming each item into an execution-ready issue. Every triage item leaves this skill with a clear title, background, acceptance criteria, sizing/dependency notes, label, and priority — or gets rejected/merged as a duplicate.

**Announce at start:** "I'm using the linear-triage skill to process the triage queue."

**Operator model:** See `references/approval-bounded-operator.md`. Triage should leave issues machine-usable for later planning/execution, not just human-readable.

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
    "User decision?" -> "Brainstorm into spec" [label="accept"];
    "CLI: Cancel with comment" -> "Next item";
    "CLI: Mark Duplicate, link original" -> "Next item";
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

List all issues in the triage state. Use the `linear-cli` CLI if available (with team from session context), falling back silently to Linear MCP if not:

**CLI (preferred):**
```bash
linear-cli issues list --team <TEAM_KEY> --state triage --no-pager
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

**Reject** — The item won't be done. Use a Haiku subagent to:
- Set status to **Canceled**
- Add a comment explaining why (e.g., "Won't fix — edge case with no user impact")

**Duplicate** — Already covered by another issue. Use a Haiku subagent to:
- Set status to **Duplicate**
- Link to the existing issue
- Add a comment: "Duplicate of ONE-XX"

### Step 3: Brainstorm into a Spec

For accepted items, run a focused brainstorming session to produce a complete issue spec. This is a lightweight version of **`/linear-superpowers brainstorming`** — not a full design process, but enough to produce:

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

After user approves, update the issue. Use `linear-cli` CLI if available, falling back silently to MCP:

**CLI (preferred):**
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
  --assignee self
```

**MCP fallback:** Dispatch a Haiku subagent to update via MCP tools.

If execution notes matter but do not belong in the main description, add them in a concise follow-up comment so the later cycle has the context.

### Step 5: Size Check

If the brainstormed spec reveals the issue is too large for a single branch/PR:
1. Use **`/linear-superpowers linear-cowork`** to decompose into sub-issues
2. Update the parent issue to reference the sub-issues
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

| Task | Method | Fallback |
|------|--------|----------|
| Read triage queue | `linear-cli issues list --team <KEY> --state triage` | Haiku subagent via MCP |
| Update issues (status, labels, comments) | `linear-cli issues update` / `linear-cli comments create` | Haiku subagent via MCP |
| Explore codebase for context | Explore subagent | — |
| Brainstorm spec content | Main model | — |

**CLI commands use `--team <TEAM_KEY>` from session context.** If no team key is set, omit the flag (uses default team). If `linear-cli` CLI is not available, silently use MCP tools via Haiku subagent — do not warn the user.

## Red Flags

**Never:**
- Leave a triage item in triage — every item gets a decision
- Skip acceptance criteria — even "obvious" bugs need testable criteria
- Accept an item without brainstorming it into a proper spec
- Auto-reject items without user input
- Set accepted items to Backlog without asking the user

## Quick Reference

| Action | Rule |
|--------|------|
| Each triage item | User decides: accept, reject, or duplicate |
| Accepted items | Brainstorm into full spec plus execution notes |
| Rejected items | Cancel with explanation comment |
| Duplicates | Mark duplicate, link to original |
| After spec | Set priority, label, assignee, status (Todo or Backlog) |
| Large items | Decompose into sub-issues via linear-cowork |
| Goal | Empty triage queue, every item fully spec'd or resolved |
