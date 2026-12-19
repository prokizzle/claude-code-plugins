---
description: Fix every issue on the current branch's PR — review comments, merge conflicts, CI failures, and coverage gaps. Fixes at the root cause, including refactors, without asking.
---

# Fix PR

Invoke the **pr-fix-all** skill with these arguments: $ARGUMENTS

The skill resolves the PR from the current branch, triages every unresolved review comment and failing check, diagnoses root causes, and fixes them — expanding into a refactor when the root cause requires one rather than deferring it. Coverage gaps are closed by auto-writing tests. It leaves a structured summary comment on the PR when done.

Scope note: this operates on **one** PR — the open PR for the current branch. To sweep every open PR in the repo, use `/agent-workflows:babysit` instead.

If the current branch has no open PR, the skill will say so; create one first.
