# Running This Skill in a jj Repository

In a jj repository git's HEAD is detached, so `git push` has no branch to push. Use these commands in place
of the git ones. `HEAD_BRANCH` and `BASE_BRANCH` come from § 1.1. Read-only git commands still work.

| Step | Command |
|---|---|
| § 1.1 check the PR out | `jj git fetch`, then `jj bookmark track "$HEAD_BRANCH" --remote=origin`, then `jj new "$HEAD_BRANCH"` |
| § 1.5.1 commits behind the base | `jj git fetch`, then `jj log --no-graph -r "$HEAD_BRANCH..$BASE_BRANCH@origin"` |
| § 1.5.2 rebase | `jj rebase -b "$HEAD_BRANCH" -o "$BASE_BRANCH@origin"`. The bookmark follows the rebased commits. |
| § 1.5.3 list conflicts | `jj log -r 'conflicts()'`. The rebase does not pause on them. |
| § 1.5.3 resolve | `jj new <conflicted change>`, edit the files, `jj squash` |
| § 1.5.3 give up on the rebase | `jj op restore <id>`, with the operation id that `jj op log` shows from before the rebase |
| § 1.5.4 push | `jj git push --bookmark "$HEAD_BRANCH"`. jj checks the remote as `--force-with-lease` does, and refuses commits that still have conflicts. |
| § 3.1 commit | `jj commit -m "..."`, then `jj bookmark move "$HEAD_BRANCH" --to @-`, because bookmarks do not follow new commits |
| § 3.2 push, after the user agrees | `jj git push --bookmark "$HEAD_BRANCH"` |

A PR from a fork has its branch on the fork, not on `origin`: add it with `jj git remote add <owner> <url>`
and use `--remote <owner>` in the track and push commands.
