---
description: Fix every issue on one PR — review comments, merge conflicts, CI failures, and coverage gaps — at the root cause, including refactors. Asks which issues to fix, and asks again before pushing the fixes. Pass a PR number, or nothing for the current branch's PR.
---

# Fix PR

Invoke the **pr-fix-all** skill with these arguments: $ARGUMENTS

The skill takes the PR number, or finds the PR of the current branch, and shows its title and head branch before it writes anything. It triages every unresolved review comment and failing check, diagnoses root causes, and fixes them — expanding into a refactor when the root cause requires one rather than deferring it. Coverage gaps are closed by auto-writing tests. It leaves a structured summary comment on the PR when done.

It asks the user:
- **Which issues to fix**, after it lists them: all, critical and high only, one by one, or cancel.
- **"Push changes?"**, after the fixes are committed.
- Only when it applies: what to do with uncommitted changes when another PR's branch must be checked out, how to resolve a conflict in a migration, schema or config file, what to do when a rebase cannot be finished, and whether to set up beads for deferred items when `bd` is installed but the repo does not use it yet.

Once the user has chosen what to fix, it does not ask before it rebases a branch that is behind its base and force-pushes the result with `--force-with-lease`, writes coverage tests, or expands a fix into a refactor.

Scope note: this operates on **one** PR — the one whose number you pass, or the open PR for the current branch. To sweep every open PR in the repo, use `/agent-workflows:babysit` instead.

If the skill cannot tell which PR is meant, for example because the current branch has no open PR, it stops and says so. Pass a number or create the PR first.
