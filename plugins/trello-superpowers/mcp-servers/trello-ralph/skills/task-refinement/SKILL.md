# Task Refinement Skill

## Purpose
Generate executable implementation plans from groomed specs. The bridge between "what to build" and "how to build it."

## Trigger
Invoked by `/trello-refine` command when processing groomed tasks.

## Workflow

### Phase 1: Load Spec

Read `.claude/tasks/{trelloid}.md`:
- Extract context and approach
- Note relevant files
- Review acceptance criteria

### Phase 2: Deep-dive Investigation

For each relevant file identified in spec:

1. **Read Implementation**
   - Understand current code
   - Note patterns and conventions
   - Identify modification points

2. **Check Dependencies**
   - Trace imports/requires
   - Look for shared utilities
   - Note API boundaries

3. **Review Tests**
   - Find existing test files
   - Understand test patterns
   - Identify what needs new tests

### Phase 3: Plan Writing

Create `.claude/plans/{trelloid}.md`:

```markdown
# Implementation Plan: {Card Title}

## Spec Reference
.claude/tasks/{trelloid}.md

## Changes

### 1. {file_path}
**What:** Description of change
**How:** Specific approach (add method, modify class, etc.)
**Lines:** Approximate location (e.g., "lines 50-100")

### 2. {file_path}
...

## New Files
- {path}: Purpose

## Test Plan
- **New tests:** What to test, where
- **Existing tests:** Which to run for regression
- **Verification:** Command to verify (npm test, etc.)

## Order of Operations
1. Write failing test for X
2. Implement X
3. Verify test passes
4. Write failing test for Y
5. ...

## Estimated Iterations
How many Ralph loop iterations (helps --max-iterations)

## Completion Signal
What indicates done (all tests pass, specific output, etc.)
```

### Phase 4: Subtask Creation (Optional)

For large tasks, break into Taskwarrior subtasks:
```bash
# Parent task
task add "Parent feature" project:{board} status:pending

# Child tasks
task add "Step 1" depends:{parent_id} project:{board}
task add "Step 2" depends:{parent_id} project:{board}
```

### Phase 5: Taskwarrior Update

After plan is written:
- Set planpath UDA: `task {id} modify planpath:.claude/plans/{trelloid}.md`
- Add tag: `task {id} modify +refined`

## Plan Quality Checklist

- [ ] Each file change has specific location (lines/method)
- [ ] New files have clear purpose
- [ ] Test strategy covers new + regression
- [ ] Order of operations is logical
- [ ] Estimated iterations is realistic
- [ ] Completion signal is verifiable

## Output
- Plan file: `.claude/plans/{trelloid}.md`
- Updated Taskwarrior task with planpath UDA and +refined tag
- Optional: subtasks for complex work

## Key Principles
- Plans should be executable without additional questions
- Include specific file:line references
- Always include test strategy
- Order changes logically (read-first, then write)
