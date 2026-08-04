---
name: executing-plans
description: "Use when executing a written implementation plan in a separate session where each batch must be summarised for syncing back to Linear and hand off to finishing-a-development-branch at the end. For plan execution not tracked in Linear, use the plain superpowers executing-plans skill."
---

# Executing Plans

## Overview

Load plan, identify approval boundaries, execute only the approved batch, verify results, and prepare factual sync updates before declaring progress.

**Announce at start:** "I'm using the executing-plans skill to implement this plan."

**Note:** Tell your human partner that Superpowers works much better with access to subagents. The quality of its work will be significantly higher if run on a platform with subagent support (such as Claude Code or Codex). If subagents are available, use `linear-superpowers:subagent-driven-development` instead of this skill.

**Operator model:** See `references/approval-bounded-operator.md`. This skill is for bounded autonomy, not blind batch execution.

## The Process

### Step 1: Load and Review Plan
1. Read plan file
2. Review critically - identify questions, missing dependencies, missing verification, and any task-level approval gates
3. If concerns or missing gates exist: Raise them with your human partner before starting
4. If no concerns: Create TodoWrite and group tasks into the current approved batch

### Step 2: Confirm the Approval Envelope

Before executing, confirm what is approved right now:
- the whole plan, or
- the next batch until the next approval gate

If the plan says a task needs approval for a dependency install, migration, status mutation, or other risky action, stop at that boundary and ask.

### Step 3: Execute the Approved Batch

For each task:
1. Mark as in_progress
2. Follow each step exactly (plan has bite-sized steps)
3. Run verifications as specified
4. Capture a concise sync summary: outcome, evidence, blockers/follow-ups
5. Mark as completed

Stop the batch immediately if:
- you hit the next approval boundary
- reality diverges materially from the plan
- verification fails repeatedly
- the task turns out to be larger than the approved envelope

### Step 4: Sync and Complete Development

After each batch, present a factual summary suitable for syncing back to Linear:
- what changed
- which checks ran
- whether the next action is continue, re-plan, or ask for approval

After all tasks complete and verified:
- Announce: "I'm using the finishing-a-development-branch skill to complete this work."
- **REQUIRED SUB-SKILL:** Use `linear-superpowers:finishing-a-development-branch`
- Follow that skill to verify tests, present options, execute choice

## When to Stop and Ask for Help

**STOP executing immediately when:**
- Hit a blocker (missing dependency, test fails, instruction unclear)
- Plan has critical gaps preventing starting
- You don't understand an instruction
- Verification fails repeatedly
- You reach a task's stated approval boundary
- The required Linear sync/status mutation would overstate progress

**Ask for clarification rather than guessing.**

## When to Revisit Earlier Steps

**Return to Review (Step 1) when:**
- Partner updates the plan based on your feedback
- Fundamental approach needs rethinking

**Don't force through blockers** - stop and ask.

## Remember
- Review plan critically first
- Follow plan steps exactly and respect approval boundaries
- Don't skip verifications
- Prepare sync-ready summaries after each approved batch
- Reference skills when plan says to
- Stop when blocked, don't guess
- Never start implementation on main/master branch without explicit user consent

## Integration

**Required workflow skills:**
- **`linear-superpowers:using-git-worktrees`** - REQUIRED: Ensures isolated workspace (creates one or verifies existing)
- **`linear-superpowers:writing-plans`** - Creates the plan this skill executes
- **`linear-superpowers:finishing-a-development-branch`** - Complete development after all tasks
