---
name: jj-workflow
description: Use when working in a repo that uses jj (Jujutsu VCS), when setting up jj for a new project, or when performing version control operations in AI-coded projects. Also use when encountering git index.lock errors, merge conflict issues, or rebase pain.
---

# jj (Jujutsu) Workflow for AI-Coded Projects

jj is a Git-compatible VCS that eliminates three friction points in AI-agent workflows: index.lock contention, manual rebasing, and destructive conflict states.

## Setup a New Repo

```bash
# Install jj (macOS)
brew install jj

# Co-locate with existing git repo
jj git init --colocate

# Configure identity
jj config set --user user.name "<name>"
jj config set --user user.email "<email>"

# Track main from origin
jj bookmark track main --remote=origin
```

Add `.jj/` to `.gitignore`.

## Command Reference

| Operation | jj | NOT git |
|---|---|---|
| Status | `jj status` | ~~git status~~ |
| Diff | `jj diff` | ~~git diff~~ |
| History | `jj log` | ~~git log~~ |
| Commit all | `jj commit -m "type: desc"` | ~~git add && git commit~~ |
| Split changes | `jj split` | ~~git add -p~~ |
| New change | `jj new` | ~~git checkout -b~~ |
| Push | `jj git push` | ~~git push~~ |
| Pull | `jj git fetch` | ~~git pull~~ |
| Branch/bookmark | `jj bookmark create <n>` | ~~git branch~~ |
| Amend | `jj squash` | ~~git commit --amend~~ |
| Stash | Not needed — `jj new` | ~~git stash~~ |
| Rebase | Automatic | ~~git rebase~~ |
| Resolve conflicts | Edit files, `jj squash` | ~~git mergetool~~ |
| Undo | `jj undo` | ~~git reflog && git reset~~ |
| Discard change | `jj abandon` | ~~git reset --hard~~ |
| Copy change | `jj duplicate <id>` | ~~git cherry-pick~~ |
| Restore files | `jj restore <paths>` | ~~git checkout -- <paths>~~ |

## Key Concepts

**No staging area.** All working copy changes are tracked automatically. `jj commit` commits everything. Use `jj split` to separate changes interactively.

**Automatic rebasing.** When you edit an ancestor commit, all descendants rebase automatically. No `--continue` loops.

**Conflicts are data.** Conflicts are recorded in commits, not broken states. You can commit conflicts, switch to other work, and resolve later. The repo is never in an unrecoverable state.

**Every change is a commit.** The working copy is always a commit (the `@` revision). There's no "uncommitted changes" concept — everything is always saved.

## Commit Workflow

```bash
# Make changes to files (jj auto-tracks them)

# Commit with conventional message
jj commit -m "feat: add user authentication"

# The working copy resets to a new empty change on top
```

## PR Workflow

```bash
# Create a bookmark (branch name for GitHub)
jj bookmark create feat/my-feature

# Push to GitHub
jj git push

# Create PR (gh CLI works unchanged)
gh pr create --title "feat: my feature" --body "..."
```

## Stacked Changes

```bash
# Create first change
jj commit -m "refactor: extract auth module"

# Create second change (auto-stacks on first)
jj commit -m "feat: add OAuth provider"

# Create bookmarks for each
jj bookmark create refactor/auth -r @--
jj bookmark create feat/oauth -r @-

# Push both
jj git push
```

## Conflict Resolution

```bash
# jj status shows conflicts
jj status
# → C src/auth.rs  (conflict)

# Edit the file to resolve (no special markers needed)
# Then squash the resolution into the conflicted change
jj squash

# Or resolve later — conflicts don't block other work
jj new  # start fresh change, come back to conflicts later
```

## Agent Rules

1. **Prefer jj for all local operations** — status, diff, log, commit, split, squash
2. **Use git only for**: submodule operations, and as fallback if jj fails
3. **Never `git add`** — jj has no staging area
4. **Never `git stash`** — `jj new` preserves current work as a commit
5. **Never `git rebase`** — jj rebases automatically
6. **`jj git push` before `gh pr create`**
7. **Conflicts are safe** — commit them, resolve later

## Guard Hook

Install the `jj-guard.mjs` PreToolUse hook to intercept git write commands and suggest jj equivalents. See `hooks/jj-guard.mjs` in this plugin.

### Install hook in your project

Copy `hooks/jj-guard.mjs` to `.claude/hooks/` and add to `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node .claude/hooks/jj-guard.mjs"
          }
        ]
      }
    ]
  }
}
```

## Escape Hatch

If jj breaks, git still works — they share `.git/`. Run `jj git import` after any direct git operation to re-sync.

To remove jj entirely: `rm -rf .jj/` — the git repo is untouched.
