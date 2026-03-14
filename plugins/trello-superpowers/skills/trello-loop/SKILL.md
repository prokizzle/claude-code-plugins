---
name: trello-loop
description: "Autonomous Trello board processor. Uses ralph-loop to continuously pick cards from Backlog, Needs Refinement, and Icebox lists — brainstorm/plan/execute each one, commit, move to Done, push, and pick the next card. Invoke with /trello-loop."
---

# Trello Loop — Autonomous Board Processor

Uses ralph-loop to continuously process Trello cards across all board lists, running scrum ceremonies as needed.

## When to Use

- User wants to autonomously work through their Trello board
- User invokes `/trello-loop`
- User says "process the board", "work through the backlog", "auto-pilot"

---

## Board Lists (Processing Order)

The board has these lists, processed in priority order:

| List | Role | Processing |
|------|------|-----------|
| **Backlog** | Upcoming work ready to pick up | Process FIRST — top of list = highest priority |
| **Needs Refinement** | Has detail but not sprint-ready | Refine (add AC checklists), then process |
| **Icebox** | Deferred/someday items | Process last, only when Backlog is also empty |
| **In Progress** | Actively being worked | Skip — another agent may own these (check comments) |
| **Needs Review** | Awaiting stakeholder review | Skip — these need human review |
| **Blocked** | Waiting on external input | Skip — note the blocker, move on |
| **Done** | Completed work | Destination for finished cards |
| **Wont Do** | Rejected/deferred permanently | Ignore |

---

## Agent Ownership — Check-In / Check-Out via Comments

Multiple agents may work the same board simultaneously. To prevent conflicts, agents **claim ownership** of cards via comments before starting work.

### Check-In (Claiming a Card)

Before moving a card to In Progress, add a comment to claim it:

```
trello_add_comment(cardId, "🤖 AGENT CHECK-IN\nAgent: <agent-session-id>\nTimestamp: <ISO8601>\nStatus: WORKING")
```

The `<agent-session-id>` is a short identifier for this agent session (e.g., the first 8 chars of a UUID, or `trello-loop-<timestamp>`). Generate one at the start of the loop and reuse it for all cards in this session.

### Check-Out (Releasing a Card)

When done with a card (moved to Done, Blocked, or abandoned), add a release comment:

```
trello_add_comment(cardId, "🤖 AGENT CHECK-OUT\nAgent: <agent-session-id>\nTimestamp: <ISO8601>\nStatus: DONE")
```

### Checking Ownership Before Picking a Card

Before claiming any card, check if another agent owns it:

1. Call `trello_get_comments(cardId)`
2. Look for the **most recent** comment matching `AGENT CHECK-IN` or `AGENT CHECK-OUT`
3. If the most recent ownership comment is a `CHECK-IN` (not followed by a `CHECK-OUT`):
   - **Another agent owns this card — skip it**
   - Pick the next card in the list instead
4. If the most recent ownership comment is a `CHECK-OUT`, or there are no ownership comments:
   - **Card is available — claim it**

### Handling the In Progress List

Cards already in the In Progress list belong to whoever put them there:

- **DO NOT** pick up or modify cards in In Progress unless you can confirm ownership
- During standup, report In Progress cards but do not process them
- If a card in In Progress has a stale `CHECK-IN` (> 2 hours old with no activity), report it in the standup as potentially abandoned — but do NOT claim it automatically

### Ownership Comment Format

Always use this exact format so agents can parse it reliably:

```
🤖 AGENT CHECK-IN
Agent: trello-loop-1707350400
Timestamp: 2026-02-08T12:00:00Z
Status: WORKING
```

```
🤖 AGENT CHECK-OUT
Agent: trello-loop-1707350400
Timestamp: 2026-02-08T12:45:00Z
Status: DONE
```

---

## Setup: Invoke Ralph Loop

When this skill is triggered, invoke the `ralph-loop:ralph-loop` skill with:

```
/ralph-loop <PROMPT_BELOW> --max-iterations 50 --completion-promise 'BACKLOG EMPTY'
```

### The Ralph Prompt

---

**You are running a Trello-driven development loop. Each iteration = one card shipped.**

## Iteration Protocol

### 1. Scrum — Assess Board State

Call `trello_get_lists` to get all lists. Map list names to IDs for:
- **Backlog** — upcoming work, ready to pick up (top = highest priority)
- **Needs Refinement** — has some detail, needs AC/cleanup before starting
- **Icebox** — deferred/someday items, lowest priority
- **In Progress** — active work
- **Needs Review** — awaiting human review (skip these)
- **Blocked** — waiting on external input (skip these)
- **Done** — finished work

Call `trello_get_cards_by_list` on Backlog, Needs Refinement, Icebox, In Progress, Blocked, and Done.

Print a standup summary:

```
═══ BOARD STATUS ═══
Done:             [count] cards
In Progress:      [count] cards (skipping — owned by other agents)
Needs Review:     [count] cards (skipping — need human review)
Blocked:          [count] cards (skipping — external dependencies)
Backlog:          [count] cards
Needs Refinement: [count] cards
Icebox:           [count] cards
═══════════════════
Processable cards remaining: [Backlog + Needs Refinement + Icebox count]
Agent session: [agent-session-id]
```

### 2. Check Completion

If **all three processable lists** (Backlog, Needs Refinement, Icebox) are empty:
- Output: `<promise>BACKLOG EMPTY</promise>`
- This ends the loop.
- Note: In Progress cards are **not** counted — they belong to other agents.

### 3. Skip In Progress Cards

Do NOT touch cards in the In Progress list — they belong to other agents.

- Report In Progress card count in the standup (Step 1) but do not process them
- If a card has a stale `CHECK-IN` (> 2 hours old, no activity), mention it in the standup as potentially abandoned — but do NOT claim it
- Only process cards you personally checked in during this session

### 4. Pick Next Card (Priority Order)

Pick the next available card in this order:

**Backlog first:**
- Pick the top card (first in list = highest priority)
- These are ready to work on — skip brainstorming unless the card is vague

**Then Needs Refinement:**
- Pick the top card
- Before starting work, run a **mini-refinement**:
  1. Call `trello_get_card` for full details
  2. Call `trello_get_checklists` to check for existing AC
  3. If the card has AC written in the description but not as a checklist: convert description AC to a Trello checklist with `trello_add_checklist`
  4. If the card is missing AC entirely: brainstorm to define scope, then add AC
  5. Move the card to In Progress after refinement

**Then Icebox:**
- Pick the top card
- These are typically the vaguest — always brainstorm

Before claiming any card, **check ownership** (see Agent Ownership section above):
1. Call `trello_get_comments(cardId)` on the candidate card
2. If the most recent ownership comment is a `CHECK-IN` with no `CHECK-OUT` → **skip this card**, pick the next one
3. If a card is blocked by another card that is In Progress and owned by another agent → **skip this card**, pick the next one from a different list or lower in the same list

After selecting an available card:
1. **Check in:** Call `trello_add_comment` with `AGENT CHECK-IN` (see format above)
2. Call `trello_move_card` to move it to In Progress
3. Call `trello_get_card` to get full details (description, checklists, comments)

### 5. Assess Card Type and Clarity

Read the card's name, description, checklists, and comments. Determine the card type:

**Spike/Research card** → Go to Step 6A:
- Title starts with "Spike:", "Research:", or "Investigate:"
- Description says "investigate", "research", "evaluate", "compare", "explore"
- Has a "spike" or "research" label
- No clear implementation path — needs research first

**Epic** → Break down before processing:
- Multi-day, multi-feature scope
- Covers multiple independent concerns
- Break into sub-cards with `trello_create_sub_card` (auto-links to parent)
- Add a tracking checklist to the epic with `trello_add_checklist`
- Move the epic to Icebox or archive it
- Process the sub-cards individually (pick the first one and continue)

**Clear card** → Go to Step 6B (skip brainstorming):
- Has specific acceptance criteria or checklists
- Description clearly states what to build/fix
- Technical approach is obvious (bug fix, config change, simple feature)
- Came from Backlog with good detail

**Needs clarification** → Go to Step 6B (brainstorm first):
- One-liner title with no description
- Multiple valid approaches or architectural decisions needed
- New feature with design trade-offs
- Ambiguous scope
- Came from Icebox or Backlog with no description

### 6A. Spike — Research and Document

For spike/research cards, the deliverable is a **research doc**, not code.

1. **Investigate:** Invoke `superpowers:brainstorming` with the research question
   - Evaluate 2-3 options with trade-offs
   - Assess feasibility, effort, and risk
   - Arrive at a recommendation

2. **Write research doc** to `docs/spikes/YYYY-MM-DD-<topic>.md`:
   ```markdown
   # Spike: <Research Question>
   ## Context
   ## Options Evaluated
   ### Option A — Pros / Cons / Effort
   ### Option B — Pros / Cons / Effort
   ## Recommendation
   ## Follow-Up Cards
   ```

3. **Create follow-up cards** if the spike recommends action:
   - Check if spike has a parent card via `trello_get_card_attachments`
   - If parent exists: `trello_create_sub_card` to link follow-ups to same parent
   - Otherwise: `trello_add_card` in Backlog list

4. **Ship the spike:** Commit the research doc (`docs:` commit type), skip coverage gate (no code), proceed to Step 8

### 6B. Brainstorm → Plan → Execute

**If card needs clarification:**
- **REQUIRED SUB-SKILL:** Invoke `superpowers:brainstorming`
- Pass the card name and description as the topic

**Plan the work:**
- **REQUIRED SUB-SKILL:** Invoke `superpowers:writing-plans`
- Use the card details (and brainstorm design if created) as the spec
- **Every plan MUST include test tasks** — write tests alongside or before implementation (TDD preferred)
- Plans must target **90% or higher test coverage** for all new code
- Choose subagent-driven execution (stay in this session)

**Execute the plan:**
- **REQUIRED SUB-SKILL:** Invoke `superpowers:executing-plans`
- Execute tasks in batches with checkpoints

### 7. Coverage Gate

Before shipping, verify test coverage meets the **90% minimum threshold**.

1. **Run coverage:** Execute the project's test suite with coverage reporting (e.g., `npm test -- --coverage`, `pytest --cov`, or whatever the project uses)
2. **Parse the result:** Check the overall line/statement coverage percentage
3. **If coverage >= 90%:** Proceed to Ship
4. **If coverage < 90%:**
   - Identify which files/functions introduced by this card lack tests
   - Write additional tests to bring coverage back above 90%
   - Re-run the coverage check
   - Repeat until >= 90% or 3 attempts exhausted
5. **If still under 90% after 3 attempts:**
   - Call `trello_add_comment` on the card noting the coverage gap and which files need tests
   - Ship anyway but flag it in the commit message: `chore: coverage below 90% threshold — needs follow-up tests`

Include coverage in the standup summary:

```
═══ COVERAGE CHECK ═══
Before:  [X]%
After:   [Y]%
Status:  [PASS >= 90% | WARN < 90%]
═══════════════════════
```

### 8. Ship It

After execution and coverage gate pass:

1. **Commit:** Run `git status` and `git diff`. Stage relevant files. Write a Conventional Commit referencing the card name in the body (`Trello: <card-name>`). Include co-author line:
   ```
   Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>
   ```
2. **Check out:** Call `trello_add_comment` with `AGENT CHECK-OUT` (see ownership format above)
3. **Move to Done:** Call `trello_move_card` with the card ID and the Done list ID
4. **Comment:** Call `trello_add_comment` on the card with commit hash, message, branch name, and coverage percentage
5. **Check off AC:** If the card has checklists, mark all items as complete with `trello_update_check_item`
6. **Push:** Run `git push` (or `git push -u origin <branch>` if no upstream)

### 9. Loop

After shipping, the iteration ends. Ralph loop feeds this same prompt back. The next iteration starts at Step 1 (Scrum) again, picks the next card, and continues.

## Handling Special Cases

### Blocked Cards
- Do NOT process cards in the Blocked list
- If you discover a card is blocked during execution (external dependency, missing info):
  1. Call `trello_add_comment` explaining the blocker
  2. Call `trello_add_comment` with `AGENT CHECK-OUT` (Status: BLOCKED)
  3. Call `trello_move_card` to move it to the Blocked list
  4. Pick the next card instead

### Blocked by In-Progress Card (Another Agent)
- If a card depends on work that is currently In Progress and owned by another agent:
  1. Do NOT wait — skip this card entirely
  2. Call `trello_add_comment` noting which card blocks it and that another agent owns the dependency
  3. Call `trello_add_comment` with `AGENT CHECK-OUT` (Status: BLOCKED)
  4. Move the card to Blocked
  5. Pick the next available card from a different area of the board
  6. Prioritize cards with no dependencies on In Progress work

### Needs Review Cards
- Do NOT process cards in Needs Review — they need human eyes
- Report them in the standup summary so the user knows they're pending

### Cards That Are Too Large (Epics)
- If a card is an epic (multi-day, multi-feature scope):
  1. Break it into sub-cards with `trello_create_sub_card` (auto-links bidirectionally to parent)
  2. Add a tracking checklist to the epic with `trello_add_checklist`
  3. Move the epic to Icebox or archive it
  4. Process the sub-cards individually

### Stuck After 3 Attempts
- If tests fail 3 times or implementation hits a wall:
  1. Call `trello_add_comment` documenting what was tried and what failed
  2. Call `trello_add_comment` with `AGENT CHECK-OUT` (Status: STUCK)
  3. Move the card to Blocked
  4. Pick the next card

## Running Scrum Ceremonies

The loop can invoke the `trello-scrum` skill for deeper board analysis when needed:

- **Before the first iteration:** Optionally run a standup to orient (the scrum standup output format from the trello-scrum skill)
- **Every 5 iterations:** Run a quick WIP check and blocker patrol
- **If Backlog is empty but Icebox has cards:** Run a mini backlog grooming on Icebox cards before processing them — this promotes the best candidates

## Safety Rules

- Never commit secrets, debug logs, `.env` files, or credentials
- Always review `git diff` before committing
- Prefer specific `git add <files>` over `git add -A`
- Each card should be on its own branch when possible: `git checkout -b feature/<card-name-slug>`

---

## Invoking This Skill

When the user triggers `/trello-loop`:

1. Call `trello_get_lists` to verify the Trello MCP is connected
2. Call `trello_get_cards_by_list` on Backlog, Needs Refinement, and Icebox
3. Report:
   ```
   Board scan complete.
   Backlog:          [N] cards
   Needs Refinement: [N] cards
   Icebox:           [N] cards
   ─────────────────────────
   Total processable: [N] cards

   Starting autonomous processing.
   Safety: max 50 iterations, stops when all lists are empty.
   Cancel anytime with /cancel-ralph
   ```
4. Invoke `ralph-loop:ralph-loop` with the prompt above

## Stopping

The loop stops when:
- All processable lists (Backlog, Needs Refinement, Icebox) are empty → completion promise: `BACKLOG EMPTY`
- In Progress cards are **not** counted — they belong to other agents
- Max iterations (50) reached
- User runs `/cancel-ralph`
