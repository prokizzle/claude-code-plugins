---
description: Fix every issue on one PR — review comments, merge conflicts, CI failures, and coverage gaps — at the root cause, including refactors. Asks which issues to fix, and asks again before pushing the fixes. Pass a PR number, or nothing for the current branch's PR.
---

# Fix PR

Invoke the **pr-fix-all** skill with these arguments: $ARGUMENTS

The skill takes the PR number, or finds the PR of the current branch, and shows its title and head branch before it writes anything. It triages every unresolved review comment and failing check, diagnoses root causes, and fixes them — expanding into a refactor when the root cause requires one rather than deferring it. Coverage gaps are closed by auto-writing tests. It leaves a structured summary comment on the PR when done. If auto-merge was on, it is turned off before a push and stays off; the final report says so.

The work happens in a temporary git worktree. The user's checkout, branches and uncommitted edits do not change, so after a push the user updates their local branch themselves.

It asks the user:
- **Which issues to fix**, after it lists them: all, critical and high only, one by one, or cancel.
- **"Push changes?"**, after the fixes are committed. Nothing is pushed before that, not even a rebase. On a no, it keeps the worktree, reports its path and commit, and does not touch the PR's comments or reviews.
- Only when it applies: whether local commits that are not on the PR should be pushed too, what to do with a branch it cannot safely push to, whether to push a rebase early to see CI again, how to resolve a conflict in a migration, schema or config file, what to do when a rebase cannot be finished, and whether to set up beads for deferred items when `bd` is installed but the repo does not use it yet.

Once the user has chosen what to fix, it does not ask before it rebases the branch in the worktree, writes coverage tests, or expands a fix into a refactor. After the yes, it pushes to the PR's head branch with a lease; that is a force-push if the branch was rebased.

Scope note: this operates on **one** PR — the one whose number you pass, or the open PR for the current branch. To sweep every open PR in the repo, use `/agent-workflows:babysit` instead.

If the skill cannot tell which PR is meant, for example because the current branch has no open PR, it stops and says so. Pass a number or create the PR first.
