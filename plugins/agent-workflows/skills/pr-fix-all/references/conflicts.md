# Branch Update and Conflict Resolution

All of this happens in the worktree that `start` printed (§ 1.1), in git and in jj repositories alike. Nothing here
touches the user's checkout, and nothing is pushed until the user agrees.

### 1.5.1-1.5.2 Check Branch Status and Rebase

The script rebases onto the PR's own base, which is not always the default branch, and does nothing when the branch
is already up to date. If the PR contains merge commits it merges the base instead, because a rebase would lose what
was changed in them:

```bash
bash "$PRB" rebase "$PR_NUM"   # exit 2: conflicts, go to 1.5.3. Exit 1: stop and tell the user the reason
```

`not rebased: open PRs are based on ...` means that a force-push would break those PRs. Continue without the rebase.
`not rebased: cannot push to this fork` means that no fix can be pushed: see § 1.1.

### 1.5.3 Resolve Merge Conflicts

If the rebase produces conflicts:

1. **List conflicted files:**
   ```bash
   cd "/the/printed/path" && git diff --name-only --diff-filter=U
   ```

2. **For each conflicted file**, read the conflict markers and resolve:
   - **Trivial conflicts** (whitespace, import ordering, lock files): resolve automatically using the incoming change + our additions
   - **Non-trivial conflicts** (both sides changed the same logic): read both versions, understand the intent, and merge intelligently. If the intent of either side is unclear, ground it with whichever semantic-search provider the harness exposes — see `references/codebase-search.md`; match tools by name suffix rather than hardcoding one.
   - **Dangerous conflicts** (migrations, schema files, config): stop and ask the user before resolving

3. **After resolving each file:**
   ```bash
   cd "/the/printed/path" && git add <resolved-file> && GIT_EDITOR=true git rebase --continue
   ```
   If the script said `git merge --continue`, use `git merge` here and in step 4 instead of `git rebase`.

4. **If rebase becomes unrecoverable** (too many conflicts, unclear intent):
   ```bash
   cd "/the/printed/path" && git rebase --abort
   ```
   Ask the user whether to try a merge instead or to resolve manually.

### 1.5.4 Keep the Rebase Local

Do not push the rebase on its own. It is pushed together with the fixes, after "Push changes?" (§ 3.2). Check failures
that look stale by running the same check in the worktree.

Only if a failure cannot be checked locally and may be gone after the rebase, ask the § 3.2 question now. On yes, push,
wait for CI, and read the checks again. That yes also covers the push of the fixes the user chose in § 1.10:

```bash
bash "$PRB" push "$PR_NUM"   # go on only when it prints `pushed <sha>`
```

Then run this with that sha, in the background or with a timeout of 10 minutes or more:

```bash
export NO_COLOR=1 CLICOLOR_FORCE=0
# CI creates its checks some time after the push. Until then `gh pr checks` has nothing to watch and stops at once.
for _ in $(seq 20); do
  found=$(gh pr view <number> --json headRefOid,statusCheckRollup --jq 'select(.headRefOid == "<sha>") | .statusCheckRollup | length')
  [ "${found:-0}" -gt 0 ] && break
  sleep 15
done
if [ "${found:-0}" -gt 0 ]; then
  gh pr checks <number> --watch --fail-fast >/dev/null
  # `bucket` must be in the --json field list to be filterable — omitting it makes
  # `.bucket` null, so the "fail" branch silently never matches and red checks read as green.
  gh pr checks <number> --json name,state,bucket --jq '"checks: \(length)", (.[] | select(.bucket != "pass" and .bucket != "skipping") | "\(.bucket): \(.name)")'
else
  echo "checks: not known"
fi
```

All checks pass only if it prints `checks: <N>` with N above 0 and no line below it. `not known`, 0 or no output at all is
never a pass: go on with Phase 2, and say in the summary that CI was not confirmed.

If all checks now pass and all review threads are resolved, go to § 3.5 (the merge gate), then § 3.6 (the summary).
