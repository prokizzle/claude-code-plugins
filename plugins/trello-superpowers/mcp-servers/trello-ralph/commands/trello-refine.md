# /trello-refine — Implementation Plan Generation

## Description
Semi-autonomous refinement phase that takes groomed specs and produces executable implementation plans. Bridge between "what to build" and "how to build it."

## Prerequisites
- Grooming completed: specs exist in `.claude/tasks/`
- Tasks have `specpath` UDA populated

## Usage
```
/trello-refine [--board "Board Name"] [--task-id ID]
```

## Flow

### Step 1: Find Groomed Tasks
```bash
task project:"{board}" status:pending specpath.not:
```

### Step 2: For Each Groomed Task

1. **Read Spec**
   ```bash
   cat .claude/tasks/{trelloid}.md
   ```

2. **Deep-dive Files**
   - Read relevant files identified in spec
   - Understand current implementation patterns
   - Note conventions and dependencies

3. **Write Implementation Plan**
   - Create `.claude/plans/{trelloid}.md` using template
   - Break into ordered steps
   - Include test strategy

4. **Update Taskwarrior**
   - Set `planpath` UDA to plan file path
   - Add `+refined` tag

### Step 3: Present Plans for Review
Before execution phase, show all plans to user for approval.

## Plan Output Location
`.claude/plans/{trelloid}.md`

## Subtask Creation
For large tasks, create Taskwarrior subtasks:
```bash
task add "Implementation step 1" depends:{parent_id}
task add "Implementation step 2" depends:{parent_id}
```

## Integration
Uses `skills/task-refinement` for plan writing patterns.
