# Backlog Grooming Skill

## Purpose
Interactive brainstorming-style grooming for transforming raw Trello cards into codebase-aware task specifications.

## Trigger
Invoked by `/trello-groom` command when processing feature/story cards.

## Workflow

### Phase 1: Card Presentation

Present the card to the user with:
- Title (from Taskwarrior)
- Description (from Trello or annotations)
- Labels as tags
- List membership
- Any existing comments

### Phase 2: Codebase Investigation

For the card title/description, investigate:

1. **File Search**
   - Use glob to find relevant files: `**/*.{js,ts,py,rb,go}`
   - Search for keywords from title

2. **Dependency Tracing**
   - Trace imports/requires
   - Identify related modules
   - Find configuration files

3. **Test Discovery**
   - Find existing tests for relevant files
   - Note testing patterns used

### Phase 3: Brainstorming Dialogue

Ask the user structured questions:

1. **Scope Clarification**
   - "What exactly should this feature do?"
   - "Who is the user for this?"
   - "What problem does it solve?"

2. **Alternative Exploration**
   - "What's the simplest approach?"
   - "Are there any existing patterns we should follow?"
   - "What are we explicitly NOT doing?"

3. **Risk Identification**
   - "What could go wrong?"
   - "What dependencies does this have?"
   - "What tests should we write?"

4. **Approach Proposal**
   - "Here's my proposed approach: ..."
   - "Does this sound right?"

### Phase 4: Spec Writing

Create `.claude/tasks/{trelloid}.md` using the template:

```markdown
# {Card Title}

## Trello
- Board: {board_name}
- List: {list_name}
- Card ID: {trelloid}
- Labels: {labels}

## Context
[Brief description of what this task is and why it matters]

## Codebase Investigation
- **Relevant files:** [list of file paths discovered]
- **Related tests:** [existing test files]
- **Dependencies:** [modules/services this touches]

## Approach
[What to do, step by step - written during brainstorming]

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2

## Open Questions
[Anything needing human input]

## Complexity
Estimate: S / M / L / XL
```

### Phase 5: Taskwarrior Update

After spec is written:
- Set priority: `task {id} priority:H`
- Add tags: `task {id} modify +feature +complexity_M`
- Add annotation: `task {id} annotate "Spec: .claude/tasks/{trelloid}.md"`
- Set specpath UDA: `task {id} modify specpath:.claude/tasks/{trelloid}.md`

## Tiered Handling

| Card Type | Handling |
|-----------|----------|
| feature | Full brainstorm → spec |
| bug | Auto-investigate → write repro + fix approach |
| chore | Quick groom → 2-3 line spec |
| blocked | Skip, flag for human |

## Output
- Spec file: `.claude/tasks/{trelloid}.md`
- Updated Taskwarrior task with specpath UDA

## Conventions
- Specs are version-controlled (in .claude/, not .gitignore)
- Use Taskwarrior UDAs for file references
- Tags map to Trello labels
