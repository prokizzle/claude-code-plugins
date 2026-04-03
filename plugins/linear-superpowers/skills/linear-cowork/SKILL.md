---
name: linear-cowork
description: "Use when converting an implementation plan into Linear issues and a project, or when any skill needs to create/update Linear issues. The shared conventions and issue-creation workflow for all Linear skills."
---

# Linear Cowork

Convert implementation plans into Linear projects and issues. This skill owns the issue-creation workflow and the shared conventions that all Linear skills follow.

Use the operating model in `references/approval-bounded-operator.md`: preview first, get approval, then mutate Linear.

**Related skills:**
- **`/linear-superpowers linear-cycle`** — Loop through issues and execute them
- **`/linear-superpowers linear-triage`** — Process the triage queue via brainstorming

## MCP Setup

Before using this skill, ensure the Linear MCP server is installed and authenticated. See `skills/linear-cowork/setup-guide.md` for detailed instructions.

## When to Use

```dot
digraph when_to_use {
    "What do you need?" [shape=diamond];
    "Create issues from a plan" [shape=box style=filled fillcolor=lightgreen];
    "Work through issues" [shape=box];
    "Process triage queue" [shape=box];

    "What do you need?" -> "Create issues from a plan" [label="have a plan"];
    "What do you need?" -> "Work through issues" [label="/linear-superpowers linear-cycle"];
    "What do you need?" -> "Process triage queue" [label="/linear-superpowers linear-triage"];
}
```

## Creating Issues from Plans

**Announce at start:** "I'm using the linear-cowork skill to create Linear issues from this plan."

### The Process

```dot
digraph process {
    rankdir=TB;

    "Read plan, extract all tasks" [shape=box];
    "CLI: Check Linear for existing project/issues" [shape=box];
    "Create or select Linear project" [shape=box];
    "Preview project + all issues to user" [shape=box];
    "User approves?" [shape=diamond];
    "Revise based on feedback" [shape=box];

    subgraph cluster_per_task {
        label="Per Task";
        "Main: Draft issue (title, description, criteria)" [shape=box];
        "CLI: Create issue in Linear" [shape=box];
        "Mark task complete in TodoWrite" [shape=box];
    }

    "More tasks?" [shape=diamond];
    "Summary: List all created issues with IDs" [shape=box style=filled fillcolor=lightgreen];

    "Read plan, extract all tasks" -> "CLI: Check Linear for existing project/issues";
    "CLI: Check Linear for existing project/issues" -> "Create or select Linear project";
    "Create or select Linear project" -> "Preview project + all issues to user";
    "Preview project + all issues to user" -> "User approves?" ;
    "User approves?" -> "Revise based on feedback" [label="no"];
    "Revise based on feedback" -> "Preview project + all issues to user";
    "User approves?" -> "Main: Draft issue (title, description, criteria)" [label="yes"];
    "Main: Draft issue (title, description, criteria)" -> "CLI: Create issue in Linear";
    "CLI: Create issue in Linear" -> "Mark task complete in TodoWrite";
    "Mark task complete in TodoWrite" -> "More tasks?";
    "More tasks?" -> "Main: Draft issue (title, description, criteria)" [label="yes"];
    "More tasks?" -> "Summary: List all created issues with IDs" [label="no"];
}
```

## Step-by-Step

### Step 1: Load Plan and Extract Tasks

1. Read the plan file
2. Extract every task with its full text, steps, files, acceptance criteria, dependencies, verification, approval gates, and sync expectations
3. Create a TodoWrite with all tasks
4. Note the plan's Goal, Architecture, and Tech Stack for project context

If the plan does not include explicit verification or approval-boundary information, stop and repair the plan with `/linear-superpowers writing-plans` before creating issues.

### Step 2: Check Linear Context

Check for existing projects and issues. Use `linear` CLI if available, falling back silently to MCP:

**CLI (preferred):**
```bash
# List projects
linear project list --no-pager

# List recent issues on the team
linear issue list --team <TEAM_KEY> --all-states --all-assignees --no-pager --limit 20

# Get team labels
linear label list --no-pager
```

**MCP fallback:** Dispatch a Haiku subagent to query via MCP tools.

### Step 3: Create or Select Linear Project

If a matching project exists, use it. Otherwise, create a new project:
- **Name:** The plan's feature name
- **Description:** The plan's Goal + Architecture summary
- **Status:** "Planned" or "In Progress"

Use a Haiku subagent for the API call.

### Step 4: Preview All Issues

Before creating anything, draft and present ALL issues to the user in a single preview:

```markdown
## Linear Project: [Project Name]

### Issue 1: [Feature] Add user authentication
**Priority:** Medium | **Label:** Feature | **Status:** Todo | **Assignee:** me
**Dependencies:** None
**Verification:** `pnpm test auth` and sign-in happy-path smoke test
**Approval-sensitive actions:** none
**Description:**
## Background
[From plan task context]
## Acceptance Criteria
- [ ] [From plan task steps]

---

### Issue 2: [Feature] Add session management
...
```

**Wait for user approval before creating any issues.** The user may want to:
- Adjust titles or descriptions
- Change priorities
- Remove or combine tasks
- Add additional context
- Reorder tasks based on dependencies or rollout risk
- Split risky work into separate approval boundaries

### Step 5: Create Issues (Per Task)

For each approved task, sequentially:

1. **Main model** drafts the issue content:
   - Title following `[Type] Short description` convention
   - Description with Background + Acceptance Criteria sections
   - Acceptance criteria derived from the plan's task steps
   - Map plan task type to label (Feature/Bug/Improvement)
   - Priority defaults to Medium (3) unless plan indicates otherwise
   - Preserve dependency/ordering information in the project structure or issue preview notes

2. **Create the issue in Linear.** Use `linear` CLI if available, falling back silently to MCP:

   **CLI (preferred):**
   ```bash
   cat > /tmp/linear-issue-desc.md <<'EOF'
   ## Background
   [from plan task context]

   ## Acceptance Criteria
   - [ ] [from plan task steps]
   EOF

   linear issue create \
     --team <TEAM_KEY> \
     --title "[Type] Short description" \
     --description-file /tmp/linear-issue-desc.md \
     --label "Feature" \
     --priority 3 \
     --state "Todo" \
     --assignee self \
     --project "Project Name" \
     --no-interactive
   ```

   **MCP fallback:** Dispatch a Haiku subagent to create via MCP tools.

3. Mark the task complete in TodoWrite

### Step 6: Summary

After all issues are created, present a summary:

```markdown
## Created Linear Project: [Name]

| # | Issue ID | Title | Priority | Label |
|---|----------|-------|----------|-------|
| 1 | ONE-42 | [Feature] Add user auth | Medium | Feature |
| 2 | ONE-43 | [Feature] Add sessions | Medium | Feature |
| 3 | ONE-44 | [Chore] Set up CI pipeline | Medium | Improvement |

Project URL: [link]

Recommended execution order: ONE-42 → ONE-43 → ONE-44

Approval-sensitive issues: ONE-44 (dependency install)
```

## Issue Conventions

### Naming Rule

All issue titles MUST follow this format:

```
[Type] Short description
```

| Type | When to use |
|------|-------------|
| `[Feature]` | New functionality |
| `[Bug]` | Bug fix |
| `[Chore]` | Maintenance, dependencies, config |
| `[Refactor]` | Code restructuring without behavior change |
| `[Docs]` | Documentation changes |

### Description Template

Every issue description MUST include:

```markdown
## Background
[Why this issue exists. What problem it solves. Context from the plan.]

## Acceptance Criteria
- [ ] [Derived from plan task steps — specific, testable]
- [ ] [Another criterion]
```

### Mapping Plan Tasks to Issues

Each plan task becomes one Linear issue. The mapping:

| Plan Element | Issue Field |
|-------------|-------------|
| Task name | Title (with `[Type]` prefix) |
| Task context + plan Goal | Background section |
| Task steps + verifications | Acceptance Criteria |
| Task type (new feature, fix, etc.) | Label (Feature/Bug/Improvement) |
| Plan priority hints | Priority (default Medium) |

### Labels

| Label | Color | When to use |
|-------|-------|-------------|
| Feature | purple | New functionality (`[Feature]` issues) |
| Bug | red | Bug fixes (`[Bug]` issues) |
| Improvement | blue | Enhancements, refactors, chores, docs |

### Priority

Default to **Medium (3)** unless the plan or user specifies otherwise.

| Value | Level | When to use |
|-------|-------|-------------|
| 1 | Urgent | Production down, data loss, security vulnerability |
| 2 | High | Blocks other work, major user-facing issue |
| 3 | Medium | Default — standard feature work, normal bugs |
| 4 | Low | Nice-to-have, minor polish, tech debt |

### Default Assignment

Assign all issues to "me" (the current authenticated user) unless the user specifies otherwise.

### Status

All new issues default to **Todo**. Do not set to Backlog unless the user requests it.

## Execution Strategy

| Task | Method | Fallback |
|------|--------|----------|
| List projects | `linear project list` | Haiku subagent via MCP |
| List recent issues | `linear issue list --team <KEY>` | Haiku subagent via MCP |
| List labels | `linear label list` | Haiku subagent via MCP |
| Create project | Haiku subagent via MCP | — |
| Create issue | `linear issue create --team <KEY>` | Haiku subagent via MCP |
| Explore codebase | Explore subagent | — |
| Draft issue content | Main model | — |

**CLI commands use `--team <TEAM_KEY>` from session context.** If no team key is set, omit the flag (uses default team). If `linear` CLI is not available, silently use MCP tools via Haiku subagent — do not warn the user.

**Key rules:**
- Always preview ALL issue content before submission
- Content that users will see must be drafted by the main model for quality
- One issue created at a time (sequential, not parallel) to maintain ordering
- Do not create executable issues from plans that are missing verification or approval-boundary details

## Red Flags

**Never:**
- Create issues without user preview and approval
- Skip the Background or Acceptance Criteria sections
- Use Backlog status for new issues (use Todo)
- Create duplicate issues without checking existing ones first
- Skip the project creation step when plan has 3+ tasks
- Guess at team IDs or label IDs — always read from Linear first (use `linear team list` / `linear label list`)
- Create all issues in parallel (ordering matters for dependencies)
- Convert vague tasks into Linear issues without first repairing the plan

## Quick Reference

| Action | Rule |
|--------|------|
| Trigger | Have a plan, want issues not code |
| Issue title | `[Type] Short description` |
| Issue description | Background + Acceptance Criteria from plan |
| Assign issue | Default to "me" |
| Label | Auto-apply: Feature / Bug / Improvement |
| Priority | Default to Medium (3) |
| New issue status | Todo |
| Project | Create if 3+ issues, reuse if exists |
| Preview | Required before creating any issues |
| Missing verification/approval info | Stop and repair the plan first |
| Read/write Linear | Haiku subagent |
| Draft issue content | Main model |
