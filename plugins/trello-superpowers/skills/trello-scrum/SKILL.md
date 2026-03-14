---
name: trello-scrum
description: >
  Run agile ceremonies on the Trello board: standup, backlog grooming,
  refinement, sprint planning, retrospective, epic breakdown, spike
  creation, and scrum master duties. Triggers on: standup, grooming,
  refinement, sprint, retro, scrum, agile, ceremony, backlog, WIP,
  velocity, blocked, board review, epic, spike, research, sub-card.
---

# Trello Agile Scrum Master

Run agile ceremonies and scrum master workflows using the Trello MCP tools.
Requires the `trello` MCP server (see `.mcp.json`). Tools use their raw names (no `mcp__trello__` prefix).

---

## Available Trello MCP Tools (23 total)

### Board & Lists
| Tool | Required Args | Description |
|------|---------------|-------------|
| `trello_get_lists` | — | Get all lists on the board |
| `trello_add_list` | `name` | Create a new list on the board |
| `trello_archive_list` | `listId` | Archive (close) a list |
| `trello_get_board_labels` | — | Get all labels defined on the board |
| `trello_get_board_members` | — | Get all members of the board |
| `trello_get_recent_activity` | — | Get recent board activity (optional: `limit`, default 10) |
| `trello_search_all_boards` | `query` | Cross-board search across the workspace (optional: `limit`, default 10) |

### Cards
| Tool | Required Args | Description |
|------|---------------|-------------|
| `trello_get_cards_by_list` | `listId` | Get all cards in a specific list |
| `trello_get_card` | `cardId` | Get full details of a single card (incl. members) |
| `trello_get_my_cards` | — | Get all cards assigned to your account |
| `trello_add_card` | `listId`, `name` | Create a new card (optional: `description`, `dueDate`, `labels[]`) |
| `trello_update_card` | `cardId` | Update card fields (optional: `name`, `description`, `dueDate`, `labels[]`) |
| `trello_move_card` | `cardId`, `listId` | Move card to a different list (optional: `position`: "top"/"bottom"/number) |
| `trello_archive_card` | `cardId` | Archive (close) a card |

### Comments
| Tool | Required Args | Description |
|------|---------------|-------------|
| `trello_add_comment` | `cardId`, `text` | Add a comment to a card (supports Markdown) |
| `trello_get_comments` | `cardId` | Get all comments on a card |

### Checklists
| Tool | Required Args | Description |
|------|---------------|-------------|
| `trello_get_checklists` | `cardId` | Get all checklists and items for a card |
| `trello_add_checklist` | `cardId`, `name` | Add a checklist to a card (optional: `items[]` to add items immediately) |
| `trello_update_check_item` | `cardId`, `checkItemId`, `state` | Mark checklist item as "complete" or "incomplete" |

### Parent/Sub-Card Linking
| Tool | Required Args | Description |
|------|---------------|-------------|
| `trello_get_card_attachments` | `cardId` | Get all attachments/linked cards on a card |
| `trello_link_cards` | `parentCardId`, `childCardId` | Link a child card to a parent (epic→sub-card) |
| `trello_create_sub_card` | `parentCardId`, `listId`, `name` | Create a new card and link it bidirectionally to a parent (optional: `description`, `dueDate`, `labels[]`) |
| `trello_remove_attachment` | `cardId`, `attachmentId` | Remove an attachment/link from a card |

---

## Pre-Ceremony: Board Discovery

**Every ceremony starts the same way.** Fetch and internalize the board state before doing anything else.

```
1. trello_get_lists             → Map list names to IDs
2. trello_get_board_labels      → Map label names/colors to IDs (identify "blocked", "bug", "priority" etc.)
3. trello_get_board_members     → Know the team
4. trello_get_cards_by_list     → For EACH list, get cards (run in parallel where possible)
5. trello_get_recent_activity   → Last 50 actions for context (limit: 50)
```

After fetching, mentally categorize lists by their role. Common patterns:

| Board Role | Typical List Names |
|------------|-------------------|
| Icebox | "Ideas", "Someday", "Icebox" |
| Backlog | "Backlog", "To Do", "Upcoming" |
| Ready | "Ready", "Sprint Backlog", "This Sprint" |
| In Progress | "In Progress", "Doing", "WIP" |
| Review | "Review", "QA", "Testing" |
| Done | "Done", "Shipped", "Complete" |
| Blocked | "Blocked", "On Hold" |

If the board doesn't have these columns, **adapt** — use whatever lists exist.

---

## Ceremony: Daily Standup

**Purpose**: What happened, what's next, what's blocked.

### Procedure

1. Run board discovery (above)
2. Check `trello_get_recent_activity` (limit: 50) for moves/updates since last standup
3. For each card in "In Progress":
   - Report: card name, who's assigned, how long it's been there (via `dateLastActivity`)
   - Flag if stale (no activity in 2+ days)
4. For each card with a "blocked" label:
   - `trello_get_comments` → check for context on what's blocking
   - Report the blocker and any noted resolution path
5. Check "Review" / "QA" list for items awaiting feedback

### Output Format

```
## Standup Summary — [date]

### In Progress (X cards)
- **[Card Name]** — assigned to [member], active [last activity]. [status note]
- ...

### Blocked (X cards)
- **[Card Name]** — blocked since [date]: [reason from comments]
- ...

### Recently Completed (since last standup)
- **[Card Name]** — moved to Done [date]
- ...

### Needs Attention
- [Stale cards, overdue items, unassigned WIP]
```

### Actions to Take
- Add standup summary as comment on blocked cards: `trello_add_comment`
- Flag overdue cards by updating description: `trello_update_card`

---

## Ceremony: Backlog Grooming

**Purpose**: Clean up the backlog. Remove stale items, ensure cards have enough detail, prioritize.

### Procedure

1. Run board discovery
2. Get all cards in backlog/icebox lists
3. For each card, evaluate:
   - **Has description?** If `desc` is empty → flag as "needs detail"
   - **Has due date?** Cards without dates drift forever
   - **Has labels?** Unlabeled cards are hard to prioritize
   - **Last activity?** Cards untouched for 30+ days → candidate for archival
   - **Has acceptance criteria?** `trello_get_checklists` → check if checklist exists

4. Present findings and ask user what to do:

### Output Format

```
## Backlog Grooming Report — [date]

### Backlog Health
- Total cards: X
- With descriptions: X / X
- With due dates: X / X
- With labels: X / X
- With acceptance criteria: X / X

### Stale Cards (no activity in 30+ days)
- **[Card Name]** — last activity [date]. Archive?
- ...

### Missing Detail
- **[Card Name]** — no description
- **[Card Name]** — no acceptance criteria
- ...

### Suggested Priority Order
1. [Card] — [reasoning]
2. [Card] — [reasoning]
```

### Actions to Take
- Archive stale cards: `trello_archive_card` (after user confirmation)
- Add missing descriptions: `trello_update_card`
- Add acceptance criteria checklists: `trello_add_checklist` with items
- Reorder by moving to top of list: `trello_move_card` with `position: "top"`

---

## Ceremony: Refinement

**Purpose**: Make backlog items sprint-ready. Break down, add acceptance criteria, estimate scope.

### Procedure

1. Run board discovery
2. Get cards from the backlog that are candidates for the next sprint
3. For each candidate card:
   - `trello_get_card` → full details
   - `trello_get_checklists` → existing criteria
   - `trello_get_comments` → prior discussion
4. For each card, assess readiness:

```
Ready = has description + has acceptance criteria + has labels + scope is clear (not a multi-sprint epic)
```

5. For cards that are NOT ready:
   - **Too big?** Break into sub-cards with `trello_create_sub_card` (auto-links to parent bidirectionally). See **Epic Breakdown** ceremony below.
   - **Missing acceptance criteria?** Add with `trello_add_checklist`:
     ```
     trello_add_checklist(cardId, "Acceptance Criteria", [
       "User can ...",
       "System validates ...",
       "Error state shows ...",
     ])
     ```
   - **Missing context?** Add a comment asking for clarification: `trello_add_comment`
   - **Needs labels?** `trello_update_card` with appropriate label IDs

### Output Format

```
## Refinement Report — [date]

### Sprint-Ready (X cards)
- **[Card Name]** — has AC, labeled, scoped ✓

### Needs Work (X cards)
- **[Card Name]** — missing: [acceptance criteria / description / labels]
  - Suggested AC: [list items]
- **[Card Name]** — too large, suggest splitting into:
  - "[Sub-task 1]"
  - "[Sub-task 2]"

### Questions for Product Owner
- [Card]: [specific question]
```

---

## Ceremony: Sprint Planning

**Purpose**: Select work for the sprint, set commitments.

### Procedure

1. Run board discovery
2. Get refined/ready cards from backlog
3. Get current sprint list (if exists) — assess carry-over
4. Present candidates sorted by priority (labels, due dates, position)
5. Ask user to select items for the sprint
6. For selected items:
   - `trello_move_card` → move to sprint list
   - `trello_update_card` → set due dates for the sprint end
   - `trello_add_comment` → note: "Added to Sprint [date range]"

### Output Format

```
## Sprint Planning — [sprint dates]

### Carry-Over from Last Sprint (X cards)
- **[Card Name]** — [reason not completed]

### Sprint Candidates (from refined backlog)
1. **[Card Name]** — [labels] — [AC count] criteria — due [date]
2. ...

### Suggested Sprint Scope
Based on [X] cards carried over and [Y] available, recommend:
- [Cards 1-N] = core commitment
- [Cards N+1, N+2] = stretch goals

### Sprint Goal
[Synthesized from selected cards]
```

---

## Ceremony: Sprint Review / Retro

**Purpose**: Review what shipped, identify improvements.

### Procedure

1. Run board discovery
2. Get cards in "Done" list
3. `trello_get_recent_activity` (limit: 100) → filter for moves to Done during sprint period
4. For each completed card:
   - `trello_get_checklists` → check completion rate of AC items
   - Note if all criteria met vs. partial completion
5. Check for cards still in progress that were planned for this sprint (missed commitments)

### Output Format

```
## Sprint Review — [sprint dates]

### Completed (X cards)
- **[Card Name]** — AC: X/Y complete
- ...

### Not Completed (carry-over)
- **[Card Name]** — still in [list], [reason/blocker]
- ...

### Velocity
- Planned: X cards
- Completed: Y cards
- Completion rate: Y/X (Z%)

### Retro Discussion Points
- What went well: [inferred from smooth completions]
- What was blocked: [from blocked cards/comments]
- What to improve: [from carry-overs and stale items]
```

### Cleanup Actions
- Archive completed cards: `trello_archive_card` (after confirmation)
- Move carry-overs back to backlog or keep in sprint: `trello_move_card`
- Add retro notes as comments on relevant cards: `trello_add_comment`

---

## Ceremony: Epic Breakdown

**Purpose**: Decompose large cards into linked sub-cards with a parent→child relationship.

### When to Use

- A card is too large for a single sprint (multi-day, multi-feature scope)
- During refinement when a card is flagged as an epic
- During backlog grooming when a card covers multiple concerns
- User says "break this down", "create an epic", "split this card"

### Procedure

1. `trello_get_card` on the epic card → read name, description, checklists
2. `trello_get_checklists` → if AC items exist, use them as sub-card candidates
3. Identify 2-6 sub-tasks that can each be completed independently
4. For each sub-task:
   ```
   trello_create_sub_card(
     parentCardId: "<epic-card-id>",
     listId: "<target-list-id>",    // Usually Backlog or Icebox
     name: "<sub-task-name>",
     description: "<scope and AC for this piece>",
     labels: [<inherit from parent>]
   )
   ```
   This automatically creates bidirectional links (parent→child AND child→parent).
5. Add a checklist to the epic card tracking sub-card completion:
   ```
   trello_add_checklist(epicCardId, "Sub-Cards", [
     "Sub-card 1: <name>",
     "Sub-card 2: <name>",
     ...
   ])
   ```
6. Update the epic description to note it's been broken down:
   ```
   trello_update_card(epicCardId, { description: "<original desc>\n\n---\nEpic broken into sub-cards. See linked cards." })
   ```
7. Move the epic to Icebox or archive it (sub-cards are the active work now)

### Output Format

```
## Epic Breakdown — [epic name]

### Parent Card
- **[Epic Name]** — [original list]

### Sub-Cards Created ([N] total)
1. **[Sub-Card Name]** → [target list] — [brief scope]
2. **[Sub-Card Name]** → [target list] — [brief scope]
...

### Linking
- All sub-cards linked to parent (bidirectional)
- Parent tracking checklist created
- Parent moved to: [Icebox / archived]
```

---

## Ceremony: Spike / Research Card

**Purpose**: Create and manage time-boxed research tasks that produce documentation instead of code.

### What is a Spike?

A spike is a research card used when:
- A technical decision needs investigation before implementation
- Multiple approaches exist and trade-offs need evaluation
- A dependency or integration needs feasibility assessment
- The team lacks enough knowledge to estimate or plan a feature

Spikes produce **research documents**, not code commits.

### Creating a Spike

1. Create the spike card with a clear research question:
   ```
   trello_add_card(listId, "Spike: <research question>", {
     description: "## Research Question\n<what we need to learn>\n\n## Time Box\n<max effort, e.g., 2 hours>\n\n## Expected Output\nResearch doc at docs/spikes/YYYY-MM-DD-<topic>.md"
   })
   ```
2. Add a "spike" or "research" label if one exists (check `trello_get_board_labels`)
3. Add an acceptance criteria checklist:
   ```
   trello_add_checklist(cardId, "Acceptance Criteria", [
     "Research question answered",
     "2-3 options evaluated with trade-offs",
     "Recommendation documented",
     "Research doc saved to docs/spikes/",
     "Follow-up cards created if needed"
   ])
   ```

### Identifying Spikes During Grooming/Refinement

During backlog grooming or refinement, flag a card as a spike when:
- Description says "investigate", "research", "evaluate", "compare", "explore"
- Card title starts with "Spike:", "Research:", or "Investigate:"
- Card has no clear implementation path — needs investigation first
- Multiple valid architectural approaches with unclear trade-offs

### Spike Deliverable Format

When a spike is completed, it should produce a research doc:

```
docs/spikes/YYYY-MM-DD-<topic>.md
```

With this structure:
```markdown
# Spike: <Research Question>

## Context
<Why this research was needed>

## Options Evaluated
### Option A: <name>
- Pros: ...
- Cons: ...
- Effort: ...

### Option B: <name>
- Pros: ...
- Cons: ...
- Effort: ...

## Recommendation
<Which option and why>

## Follow-Up
- [ ] <Implementation card 1>
- [ ] <Implementation card 2>
```

### After Spike Completion

1. Save the research doc to `docs/spikes/`
2. Add a comment to the spike card with the research summary: `trello_add_comment`
3. Create follow-up implementation cards if the spike recommends action:
   - If the spike was a sub-card of an epic, use `trello_create_sub_card` to link follow-ups to the same parent
   - Otherwise use `trello_add_card` in the Backlog or Icebox list
4. Move the spike card to Done: `trello_move_card`
5. Check off the AC items: `trello_update_check_item`

---

## Ongoing: Scrum Master Duties

These can be run anytime, not just during ceremonies.

### WIP Limit Check

Check "In Progress" list count. If > team size, flag it.

```
Cards in progress: X
Team members: Y
WIP ratio: X/Y — [healthy / over limit]
Recommendation: [finish before starting new work / reassign]
```

### Blocker Patrol

1. Find all cards with "blocked" label across all lists
2. For each: `trello_get_comments` → check if there's a resolution plan
3. If no plan exists, add comment: `trello_add_comment` asking for blocker details

### Overdue Scan

1. Scan all cards across all lists
2. Flag any where `due` is in the past and card is not in Done
3. Report with how overdue and which list they're in

### Board Hygiene

1. Cards in "Done" older than 2 weeks → suggest archiving
2. Empty lists → suggest archiving
3. Cards with no labels → flag for categorization
4. Cards with no members → flag for assignment

---

## Adapting to the Board

This skill is board-structure-agnostic. On first run:

1. Fetch lists and map them to roles (backlog, WIP, done, etc.)
2. If the board uses non-standard names, **ask the user** which list serves which role
3. Cache the mapping for the rest of the conversation
4. If lists are missing (e.g., no "Blocked" list), suggest creating one: `trello_add_list`

The board may use labels for priority (P0/P1/P2), type (bug/feature/chore), or status (blocked/needs-review). Discover this via `trello_get_board_labels` and adapt terminology accordingly.
