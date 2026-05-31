---
name: graphite-workflow
description: Use when pulling Linear issues to work on and want stacked PRs via Graphite (gt). Converts Linear issue dependency chains (blocking/blocked-by and parent/child relations) into gt stacks — one branch per issue, ordered by dependency. Auto-invoked by linear-cycle at Step 6/10 when gt is available. Also use standalone: /linear-superpowers graphite-workflow <ISSUE_ID> to detect and create a stack from any issue.
---

# Graphite Workflow

Turn Linear issue dependency chains into Graphite stacked PRs. One Linear blocking chain → one gt stack. One issue → one branch → one PR.

**Announce at start:** "I'm using the graphite-workflow skill to set up a gt stack from Linear issues."

**CLI reference:** See `references/linear-cli-reference.md` for Linear commands. For gt commands, use `mcp__graphite__run_gt_cmd` as primary — it is available as a structured MCP tool.

**Key fact:** gt CLI has **no native Linear integration**. This skill bridges them: linear-cli provides issue data and relations; gt creates the stack.

---

## Core Concept: Linear Relations → gt Stack Topology

Linear blocking chains and parent/child relations map directly to gt stacks:

```
Linear relations:                      gt stack:
ENG-123 blocks ENG-124                 main
ENG-124 blocks ENG-125                  ↑
                                       ENG-123/add-user-auth        ← PR #1 (base)
                                        ↑
                                       ENG-124/add-session-mgmt     ← PR #2
                                        ↑
                                       ENG-125/add-oauth-provider   ← PR #3 (tip)
```

Rules:
- **Blocker = lower in stack.** The issue that must land first is the stack base.
- **Parent issues = stack base; children = upper layers.**
- **Independent issues (no relations to others in pull set) = separate stacks.**
- Pull only issues in **Todo / unstarted** state into a new stack. Leave In Progress issues in their existing branches.

---

## Prerequisites (One-Time Setup Per Repo)

Check and configure before first use:

```bash
# 1. Verify gt is installed
which gt || echo "gt not found — install: npm install -g @withgraphite/graphite-cli"

# 2. Disable interactive editor (critical for agentic use)
gt user editor --set none

# 3. Verify trunk is configured
gt trunk   # should check out main/master without error
# If wrong trunk: gt config set-trunk main
```

If gt is not installed, fall back to the standard `linear-git checkout <ID>` + `gh pr create` flow from linear-cycle Step 10.

---

## Step 1: Detect Stack

Given a seed issue ID, find all related issues that should be stacked together.

```bash
# Get the seed issue details
linear-cli issues list --filter identifier=<ID> --output json --compact \
  --fields identifier,title,state.type,priority --no-pager

# Get all relations for the issue
linear-relations list <ID> --output json --compact --no-pager
```

**MCP fallback:**
```
mcp__claude_ai_Linear__get_issue({ id: "<issue_id>" })
```

**Traversal algorithm:**
1. Start with the seed issue.
2. Follow `blocks` edges downward (issues this one blocks — they go above in the stack).
3. Follow `blocked_by` edges upward (issues blocking this one — they go below in the stack).
4. Follow `parent` edges to find the root if this is a child issue.
5. Include `child` issues only if they are all Todo and clearly form a sequence.
6. **Filter:** include only issues with `state.type = unstarted` (Todo). Skip In Progress, Done, or Canceled issues — they already have branches.
7. **Limit stack depth:** warn if chain exceeds 5 issues; ask user to confirm pulling that many.

**Present the detected stack before creating anything:**

```markdown
## Detected Stack for ENG-123

Stack order (base → tip):
1. ENG-121 — [Chore] Set up auth module (unblocks ENG-123) ← already In Progress, skip
2. **ENG-123** — [Feature] Add user authentication ← seed issue
3. **ENG-124** — [Feature] Add session management (blocked by ENG-123)
4. **ENG-125** — [Feature] Add OAuth provider (blocked by ENG-124)

Issues to pull: ENG-123, ENG-124, ENG-125
Stack depth: 3

Proceed with stack creation? (y/n)
```

Wait for user confirmation before proceeding.

---

## Step 2: Create the Stack

For each issue in the confirmed stack (base first, tip last):

### 2a. Move all issues to In Progress

```bash
for ID in <stack-issue-ids>; do
  linear-cli issues update $ID --state started --quiet --no-pager
done
```

### 2b. Start from trunk

```
mcp__graphite__run_gt_cmd(args: ["trunk"], cwd: "<project_root>", why: "Return to trunk before creating stack")
```

### 2c. For each issue in stack order — write code THEN create branch

The correct sequence per issue is: **write code first, then `gt create`**. Never create an empty branch.

```
# Derive branch name from issue
BRANCH="<identifier>/<slug>"
# where slug = title lowercased, spaces/specials → hyphens, truncated at 40 chars
# ENG-123 "Add user authentication" → ENG-123/add-user-authentication

# After writing code for this issue:
mcp__graphite__run_gt_cmd(
  args: ["create", "-m", "<commit message>", "<BRANCH_NAME>"],
  cwd: "<project_root>",
  why: "Create stack branch for <IDENTIFIER>"
)
```

**Commit message format:** `<issue title> (<identifier>)` — first line becomes PR title.

Example sequence for ENG-123 → ENG-124 → ENG-125:
```
# Write code for ENG-123...
gt create -m "Add user authentication (ENG-123)" ENG-123/add-user-authentication

# Write code for ENG-124 (gt is now stacked above ENG-123 automatically)...
gt create -m "Add session management (ENG-124)" ENG-124/add-session-management

# Write code for ENG-125...
gt create -m "Add OAuth provider (ENG-125)" ENG-125/add-oauth-provider
```

### 2d. Verify stack structure

```
mcp__graphite__run_gt_cmd(args: ["log", "short"], cwd: "<project_root>", why: "Verify stack structure before submitting")
```

Expected output shows branches stacked in order. Confirm the DAG is correct before submitting.

---

## Step 3: Submit the Stack

Submit all branches as PRs in one command:

```
mcp__graphite__run_gt_cmd(
  args: ["submit", "--stack", "--no-interactive", "--no-edit"],
  cwd: "<project_root>",
  why: "Create/update GitHub PRs for entire stack"
)
```

Or using the shorthand alias:
```bash
gt ss -np   # equivalent: submit --stack --no-edit --publish
```

**PR description enrichment:** After submission, add a Linear link to each PR body. For each PR in the stack:

```bash
PR_NUM=$(gh pr list --head <BRANCH_NAME> --json number --jq '.[0].number')
gh pr edit $PR_NUM --body "$(gh pr view $PR_NUM --json body --jq '.body')

---
Linear: $(linear-cli issues list --filter identifier=<ID> --output json --compact --fields url --no-pager | jq -r '.[0].url')"
```

This links each PR to its Linear issue in both directions — Graphite web app can detect the `Linear:` footer and shows the issue in the PR sidebar.

---

## Step 4: Sync Stack (Daily / Before Starting Work)

Before each work session on an existing stack:

```bash
# 1. Sync stack with latest trunk (fetches + restacks)
mcp__graphite__run_gt_cmd(args: ["sync"], cwd: "<project_root>", why: "Rebase stack onto latest main")

# If conflicts arise:
mcp__graphite__run_gt_cmd(args: ["continue"], cwd: "<project_root>", why: "Continue restack after conflict resolution")
# or abort:
mcp__graphite__run_gt_cmd(args: ["abort"], cwd: "<project_root>", why: "Abort restack on unresolvable conflict")

# 2. Re-submit to update all PRs after rebase
mcp__graphite__run_gt_cmd(args: ["submit", "--stack", "--no-interactive", "--no-edit"], cwd: "<project_root>", why: "Update PRs after sync")
```

**When to run:**
- At the start of every work session if any stack branches exist
- After a hotfix lands on main that touches files in the stack
- Before Step 10 in linear-cycle if any open PRs are stale

---

## Step 5: Stack Status

Check current stack state and cross-reference with Linear:

```bash
# Visual stack graph
mcp__graphite__run_gt_cmd(args: ["log", "short"], cwd: "<project_root>", why: "Show current stack state")

# List branches in stack order
mcp__graphite__run_gt_cmd(args: ["ls"], cwd: "<project_root>", why: "List stack branches")
```

For each branch in the stack, parse the Linear issue ID from the branch name and fetch current Linear state:

```bash
# Extract issue IDs from branch names (pattern: <TEAM>-<NUM>/*)
BRANCH_ISSUES=$(gt ls | grep -oE '[A-Z]+-[0-9]+' | sort -u)

for ID in $BRANCH_ISSUES; do
  linear-cli issues list --filter identifier=$ID --output json --compact \
    --fields identifier,title,state.name,state.type --no-pager
done
```

Present as a unified table:

```markdown
## Stack Status

| Branch | Linear Issue | State | PR |
|--------|-------------|-------|----|
| ENG-123/add-user-auth | ENG-123: Add user authentication | In Progress | #142 |
| ENG-124/add-session-mgmt | ENG-124: Add session management | In Progress | #143 |
| ENG-125/add-oauth-provider | ENG-125: Add OAuth provider | In Progress | #144 |
```

---

## Step 6: Mark Done After Merge

When a PR in the stack merges (bottom-up order — merge base PR first):

```bash
# For each merged branch, update Linear issue to Done
linear-cli issues update <ID> --state done --quiet --no-pager
linear-cli issues comment <ID> --body "Completed. PR #<NUM> merged. Stack: <stack summary>."

# After all stack PRs merge, run gt sync to clean up merged branches
mcp__graphite__run_gt_cmd(args: ["sync"], cwd: "<project_root>", why: "Clean up merged stack branches")
```

**Note on merge order:** Graphite handles the base→tip merge order automatically via the web app's merge queue or the stacked PR UI. Each PR targets its immediate parent, not main. When the base PR merges, Graphite re-targets the next PR directly to main.

---

## Modifying a Branch Mid-Stack

When review feedback requires changing an earlier branch in the stack:

```bash
# Navigate to the branch that needs changing
mcp__graphite__run_gt_cmd(args: ["checkout", "<BRANCH_NAME>"], cwd: "<project_root>", why: "Navigate to branch needing changes")

# Make changes, then:
mcp__graphite__run_gt_cmd(args: ["modify", "-a"], cwd: "<project_root>", why: "Amend branch + auto-restack all above")

# Re-submit entire stack to update all PRs
mcp__graphite__run_gt_cmd(args: ["submit", "--stack", "--no-interactive", "--no-edit"], cwd: "<project_root>", why: "Sync all PRs after mid-stack modification")
```

Use `gt modify -a` instead of `git commit --amend` — it amends the current branch AND automatically restacks all descendant branches above it.

---

## Integration with linear-cycle

The graphite-workflow skill hooks into linear-cycle at two points:

### Hook 1: Step 6 — Pull Next Todo (Stack Detection)

After linear-cycle selects the highest-priority Todo issue, immediately invoke detect-stack (Step 1 above):

```bash
# Check if gt is available
if which gt > /dev/null 2>&1; then
  # Invoke graphite-workflow detect-stack for the selected issue
  # This finds the full blocking chain in Todo state
  # Present chain + ask user to confirm pulling as a stack vs. single issue
fi
```

If the user confirms a stack: move all chain issues to In Progress, then proceed to Stack Creation (Step 2) instead of the normal single-branch flow.

If the user declines or no chain detected: proceed with the normal single-issue flow (`linear-git checkout <ID>`).

### Hook 2: Step 10a — Branch Creation

**With Graphite (stack confirmed in Hook 1):**
```
# For each issue in stack order, use gt create instead of linear-git checkout
mcp__graphite__run_gt_cmd(args: ["create", "-m", "<title> (<ID>)", "<ID>/<slug>"], cwd: "<project_root>", why: "Create stack branch for <ID>")
```

**Without Graphite (single issue or gt unavailable):**
```bash
linear-git checkout <ID>   # original linear-cycle behavior, unchanged
```

### Hook 3: Step 10c — PR Creation

**With Graphite:**
```
mcp__graphite__run_gt_cmd(args: ["submit", "--stack", "--no-interactive", "--no-edit"], cwd: "<project_root>", why: "Submit all stack branches as PRs")
```

**Without Graphite:**
```bash
linear-pr <ID> --draft    # original linear-cycle behavior, unchanged
```

### Hook 4: Step 2 — PR Health Check

Before pr-fix-all runs, sync any existing stacks:
```bash
if which gt > /dev/null 2>&1 && gt ls 2>/dev/null | grep -q .; then
  mcp__graphite__run_gt_cmd(args: ["sync"], cwd: "<project_root>", why: "Rebase existing stacks before PR health check")
fi
```

---

## Branch Naming Reference

| Linear issue | Branch name |
|-------------|-------------|
| ENG-123: "Add user authentication" | `ENG-123/add-user-authentication` |
| SCW-456: "Fix: null pointer in auth handler" | `SCW-456/fix-null-pointer-in-auth-handler` |
| APP-7: "[Feature] Dark mode toggle" | `APP-7/feature-dark-mode-toggle` |

**Slug rules:**
- Lowercase entire title
- Strip `[Type]` prefix if present (e.g., `[Feature]` → omit bracket section)
- Replace spaces and non-alphanumeric chars with hyphens
- Collapse consecutive hyphens
- Truncate at 40 chars
- Never end with a hyphen

```bash
# Slug derivation (bash):
TITLE="Add user authentication"
SLUG=$(echo "$TITLE" | sed 's/\[.*\]//g' | tr '[:upper:]' '[:lower:]' | tr -cs 'a-z0-9' '-' | sed 's/-\+/-/g' | sed 's/^-\|-$//g' | cut -c1-40)
BRANCH="${IDENTIFIER}/${SLUG}"
```

---

## Execution Strategy

| Task | Primary | Fallback |
|------|---------|----------|
| Run any gt command | `mcp__graphite__run_gt_cmd(args: [...])` | `gt <cmd>` via Bash |
| Detect issue relations | `linear-relations list <ID>` | `mcp__claude_ai_Linear__get_issue` |
| Get issue details | `linear-cli issues list --filter identifier=<ID>` | Linear MCP `get_issue` |
| Move issues to In Progress | `linear-cli issues update <ID> --state started` | Linear MCP `save_issue` |
| Create stack branches | `mcp__graphite__run_gt_cmd(["create", "-m", "...", "<branch>"])` | — |
| View stack | `mcp__graphite__run_gt_cmd(["log", "short"])` | `gt ls` |
| Submit stack | `mcp__graphite__run_gt_cmd(["submit", "--stack", "--no-interactive", "--no-edit"])` | `gt ss -np` |
| Sync stack | `mcp__graphite__run_gt_cmd(["sync"])` | `gt sync` |
| Amend + restack | `mcp__graphite__run_gt_cmd(["modify", "-a"])` | — |
| Navigate stack | `mcp__graphite__run_gt_cmd(["checkout", "<branch>"])` | `gt up` / `gt down` |
| Add Linear link to PR | `gh pr edit $PR_NUM --body "...Linear: <url>"` | — |
| Mark issue Done | `linear-cli issues update <ID> --state done` | Linear MCP `save_issue` |

---

## Red Flags

**Never:**
- Use `git commit` or `git push` when Graphite is active — always `gt create` and `gt submit`
- Create stack branches with `git checkout -b` — use `gt create` only
- Create an empty branch first, then add code — write code THEN `gt create`
- Submit individual branches — always submit the full stack with `--stack`
- Skip `gt sync` before starting a new work session on an existing stack
- Pull issues into a stack without showing the user the chain and getting confirmation
- Include In Progress or Done issues in a new stack — only Todo (unstarted) issues
- Create stacks deeper than 5 issues without explicit user confirmation

---

## Quick Reference

| Action | Command |
|--------|---------|
| Detect stack from issue | Step 1: `linear-relations list <ID>` → topological sort → present chain |
| Create stack | Step 2: `gt create -m "<msg>" <ID>/<slug>` per issue, base first |
| Submit all PRs | `mcp__graphite__run_gt_cmd(["submit", "--stack", "--no-interactive", "--no-edit"])` |
| Sync with main | `mcp__graphite__run_gt_cmd(["sync"])` |
| View stack | `mcp__graphite__run_gt_cmd(["log", "short"])` |
| Amend mid-stack | `gt checkout <branch>` → edit → `gt modify -a` → re-submit |
| Branch name | `<IDENTIFIER>/<slug>` (e.g., `ENG-123/add-user-auth`) |
| PR body | Include `Linear: <issue_url>` footer |
| Mark done | `linear-cli issues update <ID> --state done --quiet` per merged PR |
| Auto-trigger | Runs at linear-cycle Step 6 whenever gt is available |
