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

Compare current state to the default branch, including both committed and uncommitted changes:

**jj** (preferred if `.jj/` exists):
```bash
jj log -r 'mine() ~ main'    # committed changes not on main
jj diff                       # working copy changes
```

**git**:
```bash
git diff main --stat          # committed changes
git diff --stat               # uncommitted changes
git log main..HEAD --oneline  # commits since main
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

**Default to independent PRs** off the default branch. Stack PRs only when the dependency is real (PR #2 imports something PR #1 creates).

Ask for approval before executing.

## 3. Execute the Split

### Save a snapshot first

**jj**:
```bash
# Working copy is always saved — just note the current change ID
jj log -r @ --no-graph -T 'change_id ++ "\n"'
```

**git**:
```bash
# Save uncommitted work without changing the working tree
SHA=$(git stash create "pre-split")
if [ -n "$SHA" ]; then
  git update-ref "refs/backup/pre-split-$(date +%s)" "$SHA"
fi
```

### Create each PR

For each approved slice:

**jj**:
```bash
# Create a new change off main with specific files
jj new main
jj restore --from <source-change> <file1> <file2>
jj commit -m "type: description"
jj bookmark create <branch-name>
jj git push
gh pr create --title "type: description" --body "..."
```

**git**:
```bash
git checkout -b <branch-name> main
git checkout <source> -- <file1> <file2>
git add <file1> <file2>
git commit -m "type: description"
git push -u origin <branch-name>
gh pr create --title "type: description" --body "..."
```

For **stacked PRs**, create the dependent branch from the first, not from main:
```bash
# PR #2 depends on PR #1
jj new <pr1-change>    # or: git checkout -b feat/oauth refactor/auth
```

## 4. Report Back

Keep it short:

```
Split complete:
  PR #1: refactor: extract auth module → https://github.com/.../pull/101
  PR #2: feat: add OAuth provider → https://github.com/.../pull/102 (stacked on #101)
  PR #3: fix: rate limiter edge case → https://github.com/.../pull/103

Backup ref: refs/backup/pre-split-1745563200
Nothing left on working tree.
```

Do not delete the backup ref or original branch unless the user asks.

## Tips

- **Splitting a single large commit**: Use `jj split` (interactive) or `git add -p` to break it into hunks.
- **Splitting a PR that's already open**: Create new branches from main, cherry-pick relevant commits, open new PRs, then close the original.
- **Reviewer assignment**: If the user has team conventions for reviewers, apply them. Otherwise, ask.
