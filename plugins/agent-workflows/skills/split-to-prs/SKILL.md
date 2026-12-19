---
name: split-to-prs
description: Use when the user has a pile of changes to split into small, reviewable PRs — uncommitted work, a large branch, or a bloated PR. Analyzes changes, proposes a split plan, and executes after approval.
---

# Split to PRs

Turn one pile of work into small, reviewable PRs.

## Hard Rules

1. **Never act before approval.** Do not create branches, commit, push, or open PRs until the user approves the split plan.
2. **Never discard work.** No `reset --hard`, `clean -fdx`, branch deletion, force-push, or history rewrite without explicit approval.
3. **Always save a recoverable snapshot** before moving work around. The starting state might be dirty `main` — don't assume a safe branch exists.
4. **Stage named files only.** No `git add .` or `git add -A`. Stage specific files or hunks.

## 1. Analyze the Work

Compare current state to the default branch, including both committed and uncommitted changes. The git commands assume `main`; use the repo's own default branch name.

**jj** (preferred if `.jj/` exists):
```bash
jj git fetch
jj log -r 'trunk()..@'        # changes not on the default branch
jj diff                       # working copy changes
jj status                     # also lists new files that jj refused to save
```

**git**:
```bash
git fetch origin main
git diff origin/main...HEAD --stat   # committed changes
git log origin/main..HEAD --oneline  # commits since main
git diff HEAD --stat                 # uncommitted changes to tracked files
git status --short                   # new files too, marked ??
```

Also review chat history to recover intent behind each change.

## 2. Propose the Split

Present a split plan. Use judgment on detail — usually PR titles suffice. Add a one-line scope note only when a title is ambiguous.

Show a dependency diagram when there are multiple slices:

```
main ─┬─ PR #1: refactor: extract auth module
      ├─ PR #2: feat: add OAuth provider
      └─ PR #3: fix: rate limiter edge case
```

**Every PR branches off the default branch and is independently mergeable.** Do not stack PRs — no branching one PR off another, no dependent chains.

If a candidate split would force a dependency (PR #2 imports something PR #1 creates), the boundary is wrong — re-cut it. Put the shared code in the *same* PR as its first consumer, or widen one PR to swallow the seam. Do not "land one first and branch the next off it": section 3 cuts every branch from the default branch in a single pass, so nothing has merged yet at branch-creation time and a PR cut that way would not compile.

Ask for approval before executing.

## 3. Execute the Split

### Save a snapshot first

**jj**:
```bash
jj status                                       # saves the working copy, new files included
jj log -r @ --no-graph -T 'change_id ++ "\n"'   # note this ID: it is the snapshot and the <source-change> below
```

If `jj status` lists `Untracked paths`, those files are **not** saved, because jj refuses new files over a size
limit. Run the one-time `jj --config snapshot.max-new-file-size=<bytes> status` that it prints, and check again.
Do not go on while any file that matters is still listed there.

**git**:
```bash
# Save everything, new files included, without changing the working tree or the real index.
# `git add -A` writes to a temporary index here, so Hard Rule 4 holds. Run this as one block.
cd "$(git rev-parse --show-toplevel)"
REF="refs/backup/pre-split-$(date +%s)"
IDX="$(mktemp -d)/index"
cp "$(git rev-parse --git-path index)" "$IDX"
STAGED=$(git commit-tree "$(git write-tree)" -p HEAD -m "pre-split: staged") &&
GIT_INDEX_FILE="$IDX" git add -A &&
SNAP=$(git commit-tree "$(GIT_INDEX_FILE="$IDX" git write-tree)" -p HEAD -p "$STAGED" -m "pre-split: working tree") &&
git update-ref "$REF" "$SNAP" && echo "snapshot: $REF"

# Check it: nothing may be printed below the snapshot line
GIT_INDEX_FILE="$IDX" git diff --stat "$REF"
git ls-files --others --exclude-standard -z | while IFS= read -r -d '' f; do
  git cat-file -e "${REF}:${f}" || echo "MISSING: $f"
done
```

**Stop if the `snapshot:` line is missing, or if the check prints a difference or a `MISSING` file.** Nothing
has moved yet. Ignored files are not in the snapshot; name any that matter to the user.

Once the check is clean, and only then, clear the working tree so that branches can be switched:

```bash
git stash push --include-untracked -m "pre-split"   # skip when `git status --short` is empty
```

The snapshot ref is now the `<source>` for every slice. Leave the stash in place as a second copy.

### Create each PR

For each approved slice, start from the commit where the work left the default branch. Taking whole files onto a newer `main` would silently undo what others have changed in them since.

**jj**:
```bash
# Create a new change off the default branch with specific files
jj new 'fork_point(trunk() | <source-change>)'
jj restore --from <source-change> <file1> <file2>
jj commit -m "type: description"
jj bookmark create <branch-name> -r @-   # @ is the new empty change; the commit is @-
jj git push --bookmark <branch-name>     # plain `jj git push` skips new bookmarks
gh pr create --head <branch-name> --title "type: description" --body "..."
```

**git**:
```bash
git checkout --no-track -b <branch-name> "$(git merge-base origin/main <source>)"
git checkout <source> -- <file1> <file2>   # for a file the slice deletes: git rm <file>
git add <file1> <file2>
git commit -m "type: description"
git push -u origin <branch-name>
gh pr create --head <branch-name> --title "type: description" --body "..."
```

Cut every branch from the default branch, never from another PR's branch — that is what keeps each PR independently mergeable and reviewable in any order.

## 4. Report Back

Keep it short:

```
Split complete:
  PR #1: refactor: extract auth module → https://github.com/.../pull/101
  PR #2: feat: add OAuth provider → https://github.com/.../pull/102
  PR #3: fix: rate limiter edge case → https://github.com/.../pull/103

Backup ref: refs/backup/pre-split-1745563200 (jj: the source change ID)
Nothing left on working tree.
```

Do not delete the backup ref, the stash or the original branch unless the user asks.

## Tips

- **Splitting a single large commit**: Use `jj split` (interactive) or `git add -p` to break it into hunks.
- **Splitting a PR that's already open**: Create new branches from main, cherry-pick relevant commits, open new PRs, then close the original.
- **Reviewer assignment**: If the user has team conventions for reviewers, apply them. Otherwise, ask.
