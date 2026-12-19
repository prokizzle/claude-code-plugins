# Conflict Auto-Resolve Rules (Step 3)

**Auto-resolve rules** (apply ALL that apply, in order):
1. **Both sides identical**: take either.
2. **One side is purely formatting, other is logic**: take the logic side, then re-apply formatting via the project's formatter.
3. **Import/lock-file conflicts** (`package-lock.json`, `Cargo.lock`, `Package.resolved`, `*.lock`): delete the file, re-run the package manager (`npm install`, `cargo build`, `swift package resolve`), commit the regenerated file.
4. **Generated files** (`*.generated.{ts,go,swift}`, `dist/`, `build/`): delete and regenerate.
5. **One side is from this PR's branch, other is a trivial whitespace/comment change on the base branch**: take this PR's side.
6. **Conflict markers in a comment or docstring only**: merge text manually preserving both intentions.

**If none of the rules apply** (real semantic conflict): mark PR `blocked: semantic merge conflict in <file>` and continue to the next PR. Do NOT guess.

All of this happens in the worktree that `start` printed, never in the user's checkout. `$PRB` is `references/pr-branch.sh`, see Step 1:

```bash
cd "/the/printed/path" && git diff --name-only --diff-filter=U   # the conflicted files
cd "/the/printed/path" && git add <files> && GIT_EDITOR=true git rebase --continue && bash "$PRB" push <number>
```

If `rebase` said `git merge --continue`, because the PR contains merge commits, run that instead of `git rebase --continue`.
