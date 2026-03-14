# /trello-groom — Interactive Backlog Grooming

## Description
Interactive, human-in-the-loop backlog grooming that transforms raw Trello cards into codebase-aware task specifications through structured dialogue and investigation.

## Prerequisites
- Taskwarrior installed and configured with UDAs
- TrelloWarrior installed and configured
- Sync completed: `./scripts/sync.sh pull`

## Usage
```
/trello-groom [--board "Board Name"] [--limit N] [--type feature|bug|chore]
```

## Flow

### Step 1: Sync Board
Pull latest from Trello:
```bash
./scripts/sync.sh pull
```

### Step 2: List Pending Tasks
```bash
task project:"{board}" status:pending
```

### Step 3: Process Each Card

For each pending card (filtered by optional --type):

1. **Present Card Info**
   - Show title from Taskwarrior
   - Show Trello description (from TW annotations if available)
   - Show labels as tags

2. **Investigate Codebase**
   - Search for relevant files based on card title/description
   - Trace dependencies and module connections
   - Check existing tests in the area

3. **Run Brainstorming Dialogue**
   - Ask clarifying questions about scope and intent
   - Explore alternatives and tradeoffs
   - Identify risks, unknowns, and blockers
   - Propose an approach

4. **Write Spec**
   - Create `.claude/tasks/{trelloid}.md` using template
   - Include all investigation findings

5. **Update Taskwarrior**
   - Set priority (H/M/L)
   - Add tags for complexity, type
   - Add annotation with spec path

## Tiered Grooming

| Type | Approach |
|------|----------|
| feature | Full interactive brainstorm |
| bug | Auto-investigate + fix approach |
| blocked | Flag and skip |

## Spec Output Location
`.claude/tasks/{trelloid}.md`

## Integration
Uses `skills/backlog-grooming` for the brainstorming pattern.
