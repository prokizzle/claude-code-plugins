# Task Execution Skill

## Purpose
Autonomous execution of implementation plans with Ralph loop integration, attempt tracking, and Trello sync.

## Trigger
Invoked by `/trello-ralph` command during the execution loop.

## Ralph Loop Structure

```
while should_continue():
  task = get_next_task()
  if not task:
    break
  
  plan = read_plan(task.planpath)
  result = execute_plan(plan)
  
  if result.success:
    complete_task(task)
  elif result.stuck:
    mark_blocked(task, result.error)
  else:
    record_attempt(task, result.error)
  
  if should_exit():
    break
```

## Workflow

### Phase 1: Get Next Task

```bash
task project:"{board}" status:pending next
```

Select highest-priority, earliest-created task.

### Phase 2: Load Plan

Read `.claude/plans/{trelloid}.md`:
- Extract changes list
- Note order of operations
- Review test plan
- Identify completion signal

### Phase 3: Execute Plan

Follow "Order of Operations" from plan:

1. **Read First**
   - Read all files to modify
   - Understand current state

2. **Write Tests First (TDD)**
   - Write failing test
   - Run to confirm failure

3. **Implement**
   - Make the code changes
   - Run tests to confirm pass

4. **Iterate**
   - Repeat for each step in plan

### Phase 4: Verify Completion

Check against "Completion Signal":
- All tests pass?
- Specific output verified?
- Manual steps completed?

### Phase 5: Success Path

If all criteria met:
```bash
# Mark done in Taskwarrior
task {id} done

# Sync to Trello
./scripts/sync.sh push

# Git commit
git add -A
git commit -m "Complete {trelloid}: {task title}"
```

### Phase 6: Failure Path

If stuck or failed:
```bash
# Record attempt
./scripts/stuck-check.sh increment {trelloid} "{error}"

# Check if max attempts
if attempts >= 2:
  # Mark blocked
  task {id} modify +blocked +needs-human
  task {id} annotate "Blocked: {error}"
else:
  # Will retry
  continue
```

## Attempt Tracking

State file: `.claude/state/attempt-tracker.json`

```json
{
  "{trelloid}": {
    "attempts": 2,
    "last_error": "Test suite fails on assertion X",
    "files_modified": ["src/foo.rb", "spec/foo_spec.rb"],
    "last_attempt": "2026-02-13T10:30:00Z"
  }
}
```

Increment on failure:
```bash
jq ".[\"{trelloid}\"].attempts += 1" attempt-tracker.json
```

## Exit Conditions

Check after each iteration:

| Condition | Check |
|-----------|-------|
| No pending | `task project:"{board}" status:pending count` == 0 |
| Max iterations | Counter >= --max-iterations |
| All blocked | `task project:"{board}" status:pending +blocked count` == pending count |
| User cancel | Signal received |

## Error Handling

1. **Test Failures**
   - Don't modify passing tests
   - Fix implementation, not tests
   - Annotate with specific failure

2. **Merge Conflicts**
   - Don't auto-resolve
   - Annotate task +blocked
   - Move on

3. **Unknown Errors**
   - Log error with context
   - Increment attempt counter
   - Continue to next task

## Context Efficiency

- Load only plan file (not full spec)
- Read files as needed, not all at once
- Use `task next` for ~50 tokens vs 3000+ Trello MCP

## Output
- Code changes committed
- Task marked done in Taskwarrior
- Completion synced to Trello
- Attempt tracker updated
