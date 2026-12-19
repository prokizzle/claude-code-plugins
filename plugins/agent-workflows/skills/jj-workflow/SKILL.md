---
name: jj-workflow
description: Use when working in a repo that uses jj (Jujutsu VCS), when setting up jj for a new project, or when performing version control operations in AI-coded projects. Also use when encountering git index.lock errors, merge conflict issues, or rebase pain.
---

# jj (Jujutsu) Workflow for AI-Coded Projects

jj is a Git-compatible VCS that eliminates three friction points in AI-agent workflows: index.lock contention, manual rebasing, and destructive conflict states.

## Setup a New Repo

Run `bash scripts/setup.sh` (path relative to this skill's folder) to install jj if it is missing. It
uses Homebrew, and prints other install options if Homebrew is not there. Then, in the repo:

```bash
# Co-locate with existing git repo
jj git init --colocate

# Configure identity
jj config set --user user.name "<name>"
jj config set --user user.email "<email>"

# Track main from origin
jj bookmark track main --remote=origin
```

jj writes a `.gitignore` inside `.jj/`, so git already ignores that folder.

## Command Reference

| Operation | jj | NOT git |
|---|---|---|
| Status | `jj status` | ~~git status~~ |
| Diff | `jj diff` | ~~git diff~~ |
| History | `jj log` | ~~git log~~ |
| Commit all | `jj commit -m "type: desc"` | ~~git add && git commit~~ |
| Split changes | `jj split -m "type: desc" <paths>` | ~~git add -p~~ |
| New change | `jj new` | ~~git checkout -b~~ |
| Push | `jj git push -b <bookmark>` | ~~git push~~ |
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

**No staging area.** All working copy changes are tracked automatically. `jj commit` commits everything. To commit only some files, pass their paths: `jj split -m "feat: part one" <paths>`. Without paths, `jj split` opens an interactive editor, which most agents cannot use.

**Automatic rebasing.** When you edit an ancestor commit, all descendants rebase automatically. No `--continue` loops.

**Conflicts are data.** Conflicts are recorded in commits, not broken states. You can commit conflicts, switch to other work, and resolve later. The repo is never in an unrecoverable state.

**Every change is a commit.** The working copy is always a commit (the `@` revision). jj saves the files into it each time a `jj` command runs, so run `jj status` before a risky edit.

## Commit Workflow

```bash
# Make changes to files (jj auto-tracks them)

# Commit with conventional message
jj commit -m "feat: add user authentication"

# The working copy resets to a new empty change on top
```

## PR Workflow

```bash
# After `jj commit`, the finished commit is @- (@ is the new empty change)
jj bookmark create feat/my-feature -r @-

# Push to GitHub. -b is needed the first time: plain `jj git push` skips new bookmarks
jj git push -b feat/my-feature

# Create the PR. Name the branch, because git's HEAD is detached in a co-located repo
gh pr create --head feat/my-feature --title "feat: my feature" --body "..."
```

Bookmarks do not follow new commits. After another `jj commit`, run
`jj bookmark move feat/my-feature --to @-`, then push again.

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
jj git push -b refactor/auth -b feat/oauth
```

## Conflict Resolution

```bash
# jj status shows conflicts
jj status

# Start a change on top of the conflicted one, edit the files and remove the conflict markers
jj new <conflicted-change-id>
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
6. **`jj git push -b <bookmark>` before `gh pr create`**
7. **Conflicts are safe** — commit them, resolve later

## Guard Hook

Optional, for Claude Code. `scripts/jj-guard.mjs` is a PreToolUse hook that blocks git write commands in a repo with a `.jj/` folder and suggests the jj equivalent. It needs Node.

If this skill came with the `agent-workflows` plugin, the hook is already active. If you installed the skill alone, copy `scripts/jj-guard.mjs` to the project's `.claude/hooks/` and add to `.claude/settings.json`:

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

In other agents, follow the Agent Rules above. They cover the same commands.

## Escape Hatch

If jj breaks, git still works — they share the same repository. In a co-located repo, the next `jj` command picks up direct git operations; `jj git import` does it explicitly.

To remove jj entirely: `rm -rf .jj/` — the git repo is untouched.
