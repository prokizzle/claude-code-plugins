# Conflict Auto-Resolve Rules (Step 3)

**Auto-resolve rules** (apply ALL that apply, in order):
1. **Both sides identical**: take either.
2. **One side is purely formatting, other is logic**: take the logic side, then re-apply formatting via the project's formatter.
3. **Import/lock-file conflicts** (`package-lock.json`, `Cargo.lock`, `Package.resolved`, `*.lock`): delete the file, re-run the package manager (`npm install`, `cargo build`, `swift package resolve`), commit the regenerated file.
4. **Generated files** (`*.generated.{ts,go,swift}`, `dist/`, `build/`): delete and regenerate.
5. **One side is from this PR's branch, other is a trivial whitespace/comment change on the base branch**: take this PR's side.
6. **Conflict markers in a comment or docstring only**: merge text manually preserving both intentions.

**If none of the rules apply** (real semantic conflict): mark PR `blocked: semantic merge conflict in <file>` and continue to the next PR. Do NOT guess.

After resolution (jj): `jj new <branch>`, edit the conflicted files, `jj squash`, then `jj git push --bookmark <branch>`. After resolution (git): `git add <files> && git rebase --continue && git push --force-with-lease`.
