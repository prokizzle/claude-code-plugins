# Branch Update and Conflict Resolution

### 1.5.1 Check Branch Status

```bash
# The PR's own base (from § 1.1), which is not always the default branch
BASE_BRANCH=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view "$PR_NUM" --json baseRefName --jq '.baseRefName')

# Fetch latest
git fetch origin "$BASE_BRANCH"

# Check if branch is behind
BEHIND=$(git rev-list --count "HEAD..origin/$BASE_BRANCH")
echo "Branch is $BEHIND commits behind origin/$BASE_BRANCH"
```

### 1.5.2 Rebase onto the Base Branch

If the branch is behind (BEHIND > 0):

```bash
git rebase "origin/$BASE_BRANCH"
```

### 1.5.3 Resolve Merge Conflicts

If the rebase produces conflicts:

1. **List conflicted files:**
   ```bash
   git diff --name-only --diff-filter=U
   ```

2. **For each conflicted file**, read the conflict markers and resolve:
   - **Trivial conflicts** (whitespace, import ordering, lock files): resolve automatically using the incoming change + our additions
   - **Non-trivial conflicts** (both sides changed the same logic): read both versions, understand the intent, and merge intelligently. If the intent of either side is unclear, ground it with whichever semantic-search provider the harness exposes — see `references/codebase-search.md`; match tools by name suffix rather than hardcoding one.
   - **Dangerous conflicts** (migrations, schema files, config): stop and ask the user before resolving

3. **After resolving each file:**
   ```bash
   git add <resolved-file>
   git rebase --continue
   ```

4. **If rebase becomes unrecoverable** (too many conflicts, unclear intent):
   ```bash
   git rebase --abort
   ```
   Ask the user whether to try a merge instead or to resolve manually.

### 1.5.4 Force-Push Updated Branch

After successful rebase:

```bash
git push --force-with-lease
```

Wait for CI to re-run on the updated branch before proceeding to Phase 2. Some "failures" from Phase 1.5 may resolve themselves after the rebase.

Re-fetch failed checks after CI completes:
```bash
# Wait briefly for CI to trigger, then check status
gh pr checks $PR_NUM --watch --fail-fast 2>/dev/null || true
# `bucket` must be in the --json field list to be filterable — omitting it makes
# `.bucket` null, so the "fail" branch silently never matches and red checks read as green.
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks $PR_NUM --json name,state,bucket --jq '.[] | select(.bucket == "fail" or .state == "PENDING")'
```

If all checks now pass and all review threads are resolved, go to § 3.5 (the merge gate), then § 3.6 (the summary).

---
