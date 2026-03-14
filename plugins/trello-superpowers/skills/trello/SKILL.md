---
name: trello
description: "Trello-driven development loop: finish current card (commit, move to Done, push), then pick next card and start working on it (brainstorm, plan, execute). Triggers on 'done with card', 'finish task', 'ship it', 'next card', 'pick a card', or /trello."
allowed-tools: Bash(git add:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git commit:*), Bash(git push:*), Bash(git branch:*)
---

# Trello Development Loop

A full development cycle driven by Trello: finish current work, pick next card, brainstorm/plan/execute.

## When to Use

- User says they're done with a task/card ("ship it", "mark done", "finish card")
- User wants to pick up the next card ("next card", "what's next", "pick a card")
- User invokes `/trello`

## Phase 1: Finish Current Card

> Skip this phase if user is only picking a new card (no work in progress).

### Step 1: Identify the current Trello card

1. Call `trello_get_lists` to get all lists on the board
2. Identify these lists (match flexibly on name):
   - **Backlog/To Do** list — where upcoming cards live
   - **In Progress/Doing** list — active work
   - **Done/Complete** list — finished work
3. Call `trello_get_cards_by_list` on the In Progress list
4. If multiple cards, use AskUserQuestion to ask which card is being completed
5. If only one card, use that one
6. If no cards in progress, skip to Phase 2

### Step 2: Commit the work

1. Run `git status` and `git diff` to review changes
2. Run `git log --oneline -5` to match commit style
3. Stage relevant files with `git add` (prefer specific files over `git add -A`)
4. Write a commit message using Conventional Commits format:
   - Reference the Trello card name in the commit body
   - Format: `type(scope): description`
   - Include `Trello: <card-name>` in the body
5. Commit with co-author line:
   ```
   Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>
   ```

### Step 3: Move the card to Done

1. Call `trello_move_card` with the card ID and the Done list ID
2. Call `trello_add_comment` on the card with a summary: commit hash, message, branch name

### Step 4: Push

1. Run `git push` to push the branch to remote
2. If the branch has no upstream, use `git push -u origin <branch>`

### Step 5: Report completion

Summarize:
- What was committed (files changed, commit message)
- Which Trello card was moved to Done
- What branch was pushed

---

## Phase 2: Pick Next Card

### Step 6: Present the backlog

1. Call `trello_get_cards_by_list` on the Backlog/To Do list
2. Present the cards to the user as a numbered list showing:
   - Card name
   - Labels (if any)
   - Due date (if any)
3. Use AskUserQuestion to ask which card to work on next
   - Show up to 4 cards as options (ordered by position in list, top = highest priority)
   - Include "Skip — I'll pick later" as an option
4. If user skips, end the workflow here

### Step 7: Move card to In Progress

1. Call `trello_move_card` to move the selected card to the In Progress list
2. Call `trello_get_card` to get full card details (description, checklists, comments)

### Step 8: Assess card type and clarity

Read the card's name, description, checklists, and comments. Determine the card type:

**Spike/Research** — The card requires investigation, not implementation:
- Title starts with "Spike:", "Research:", or "Investigate:"
- Description says "investigate", "research", "evaluate", "compare", "explore"
- Has a "spike" or "research" label
- No clear implementation path — needs research first
- **Go to Phase 3A (Spike)**

**Clear** — The card has enough detail to write an implementation plan directly:
- Specific acceptance criteria or checklist items
- Clear description of what to build/fix
- Technical approach is obvious from context
- **Go to Phase 3B (Plan → Execute)**

**Needs clarification** — The card is vague or has multiple valid approaches:
- One-liner with no description (e.g., "Add dark mode")
- Ambiguous scope or multiple interpretations
- Architectural decisions needed
- New feature with design trade-offs
- **Go to Phase 3B (Brainstorm → Plan → Execute)**

**Epic** — The card is too large for a single iteration:
- Multi-day, multi-feature scope
- Covers multiple independent concerns
- **Break it down** using `trello_create_sub_card` (see trello-scrum Epic Breakdown ceremony)
- Process sub-cards individually

---

## Phase 3A: Spike (Research Cards)

For spike/research cards, the deliverable is a **research doc**, not code.

### Investigate:

**REQUIRED SUB-SKILL:** Invoke `superpowers:brainstorming`

Pass the card's research question as the topic. Focus on:
- Evaluating 2-3 options with trade-offs
- Assessing feasibility, effort, and risk for each
- Arriving at a recommendation

### Write Research Doc:

Save findings to `docs/spikes/YYYY-MM-DD-<topic>.md` with this structure:

```markdown
# Spike: <Research Question>

## Context
<Why this research was needed>

## Options Evaluated
### Option A: <name>
- Pros / Cons / Effort

### Option B: <name>
- Pros / Cons / Effort

## Recommendation
<Which option and why>

## Follow-Up
- [ ] <Implementation card 1>
- [ ] <Implementation card 2>
```

### Complete the Spike:

1. Commit the research doc (use `docs:` conventional commit type)
2. Add a comment to the card with the recommendation summary: `trello_add_comment`
3. Create follow-up implementation cards if needed:
   - Check if spike has a parent card via `trello_get_card_attachments`
   - If parent exists, use `trello_create_sub_card` to link follow-ups to the same parent
   - Otherwise use `trello_add_card` in Backlog or Icebox
4. Move spike to Done, push, report completion (Phase 1 steps 3-5)

---

## Phase 3B: Brainstorm → Plan → Execute

### If card needs clarification:

**REQUIRED SUB-SKILL:** Invoke `superpowers:brainstorming`

Pass the card's name and description as the topic. The brainstorming skill will:
- Ask clarifying questions one at a time
- Explore 2-3 approaches with trade-offs
- Present a design in sections for validation
- Save the design to `docs/plans/YYYY-MM-DD-<topic>-design.md`

After brainstorming completes, continue to planning below.

### Plan the work:

**REQUIRED SUB-SKILL:** Invoke `superpowers:writing-plans`

The card details (and brainstorm design doc if created) serve as the spec. The writing-plans skill will:
- Create bite-sized implementation tasks
- Include exact file paths, code, and test commands
- Save plan to `docs/plans/YYYY-MM-DD-<feature-name>.md`
- Offer execution choice (subagent-driven or parallel session)

### Execute the plan:

**REQUIRED SUB-SKILL:** Invoke `superpowers:executing-plans`

Follow the plan task by task with batch checkpoints.

### When execution completes:

Loop back to **Phase 1** — the work is done, so commit it, move the card to Done, push, and optionally pick the next card.

---

## Card Selection Heuristics

When presenting cards from the backlog, prioritize:
1. **Cards with due dates** — soonest first
2. **Cards with labels** indicating priority (e.g., "urgent", "high priority")
3. **Card position** — top of the list = highest priority (Trello convention)
4. **Cards with descriptions** — more detail = easier to start

## Important Notes

- Always review `git diff` before committing — never commit secrets or debug logs
- If there are no changes to commit, skip the commit step but still move the card
- If the Done list cannot be found by name, ask the user which list to use
- The brainstorm step is only triggered when a card lacks clarity — don't brainstorm obvious bug fixes or well-specified tasks
- Each phase can be run independently — the user can say "just pick a card" or "just ship it"
