# Refactor Escalation (Step 4.6)

Escalation procedure (autonomous, no user prompt):

1. **Capture the root cause** as a `decision` node in the thinking-graph via the `think` tool, with `addresses` edges to the comment/CI failure/coverage gap that triggered it.
2. **Dispatch `superpowers:subagent-driven-development`** with:
   - The PR's worktree path, and that all work happens in that folder: no other checkout, no new worktree
   - The root-cause diagnosis
   - The target shape of the code after the refactor
   - The files in scope (the original PR diff plus any files the root cause touches)
   - The behavior-preservation contract — which tests must keep passing, plus a directive to write characterization tests first if existing coverage is thin
3. **Run the full affected test suite** before committing. If any test that previously passed now fails, drop the refactor commits and mark PR `blocked: refactor broke <test>` so the human can review.
4. **Commit structure**: refactor and symptom-level fix as separate commits.
   - `refactor: <what changed at the structural level>`
   - `fix(<source>): <original symptom>`
   Reviewers can read each as an independent unit and revert one without the other.
5. **Update the PR description** with a "Scope expanded" note: what was originally asked, what was actually done, and the root-cause justification. The PR title stays as-is unless the refactor genuinely supersedes the original intent.
6. **Flag the PR** in the final report under `🛠️ Refactored (scope expanded)` so the human can audit.

## When a tool is missing

- **No thinking-graph** (no `think` tool): write the root cause and what it explains into the
  `refactor:` commit body and the "Scope expanded" note. Nothing else changes.
- **No `subagent-driven-development` skill**: dispatch one general-purpose subagent with the four inputs
  from step 2. Without subagents, do the refactor yourself in this session under the same contract:
  characterization tests first where coverage is thin, then the refactor, then the affected suite.

A missing tool is never a reason to mark the PR `blocked` or to defer the refactor.
