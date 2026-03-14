# /trello-ralph — Autonomous Execution Loop

## Description
Fully autonomous Ralph Wiggum loop that iterates through refined tasks, executes plans, and syncs completions back to Trello.

## Prerequisites
- Refinement completed: plans exist in `.claude/plans/`
- Tasks have `planpath` UDA populated
- Taskwarrior and TrelloWarrior configured

## Usage
```
/trello-ralph --board "Board Name" [--max-iterations N]
```

## Ralph Loop Flow

```
Loop:
  1. Get next task: task project:"{board}" status:pending next
  2. Read plan: cat .claude/plans/{trelloid}.md
  3. Execute plan (write code, run tests)
  4. If success:
     a. task {id} done
     b. ./scripts/sync.sh push
     c. git commit with task reference
  5. If stuck (2+ attempts):
     a. Annotate task with error
     b. task {id} modify +blocked
     c. Move to next task
  6. Exit conditions:
     - No pending tasks: task project:"{board}" status:pending count == 0
     - Max iterations reached
     - All remaining +blocked
     - User cancels: /cancel-ralph
```

## Attempt Tracking

Tracks failed attempts in `.claude/state/attempt-tracker.json`:
```json
{
  "{trelloid}": {
    "attempts": 2,
    "last_error": "Test suite fails on assertion X",
    "files_modified": ["src/foo.rb"]
  }
}
```

## Stuck Detection

After 2 failed attempts:
1. Revert uncommitted changes
2. Write detailed annotation on task
3. Tag task: `+blocked +needs-human`
4. Continue to next task

## Completion Sync

Push to Trello after each completion:
```bash
./scripts/sync.sh push
```

Git commit with reference:
```bash
git add -A && git commit -m "Complete {trelloid}: {task title}"
```

## Hook Integration

Uses `hooks/stop-hook.sh` to intercept exit and re-feed prompt.

## Context Efficiency

- Uses `task next` (~50-100 tokens) instead of full Trello MCP
- Plans stored in files, not passed via prompts
- Only relevant files loaded per iteration

## Exit Codes

| Code | Meaning |
|------|---------|
| 0 | All tasks complete |
| 1 | Max iterations reached |
| 2 | All remaining blocked |
| 130 | User cancelled |

## Integration
Uses `skills/task-execution` for execution patterns and Ralph loop logic.
