# PRs, Close and Sync

Detail for `beads-cycle` Steps 2, 10 and 11. One bead = one branch = one PR.

## 1. Branch

`<type>/<bead-id>-<slug>`, e.g. `fix/app-a3-crash-on-empty-feed`. Type from `issue_type`
(bug=fix, feature=feat, task/chore/spike=chore).

`<base>` is the repo default branch unless the bead says otherwise:
`NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`.

| VCS | Commands |
|---|---|
| git | `git fetch origin`, then `git checkout -b <branch> origin/<base>` |
| jj co-located | `jj git fetch`, `jj new <base>@origin`, then `jj bookmark create <branch>` |

Already exists: check it out and continue; do not create a second.

## 2. PR body

Ready for review, never `--draft`.

```
<summary>

Bead: <bead-id>
Fixes <SENTRY-SHORTID>        # only if external_ref is sentry-<SHORTID>
Linear: <LINEAR-ID>           # only if external_ref is a linear.app/.../issue/<ID> URL; plain reference

## Verification
<evidence>
```

`Fixes <SHORTID>` lets the Sentry GitHub integration resolve on release. The Linear line is a plain
reference only. Never write `Fixes`/`Closes`/`Resolves <LINEAR-ID>`: Linear's GitHub integration
would write back, and Linear is one-way (`linear-import.md` section 8). Derive both from `bd show <id> --json`
(`external_ref`, plus `sentry` labels and description for Linear beads that cite a Sentry issue).

Push the branch first. Without it a non-TTY `gh pr create` fails or prompts "Where should I push".

| VCS | Push |
|---|---|
| git | `git push -u origin <branch>` |
| jj co-located | `jj bookmark move <branch> --to @-`, then `jj git push --bookmark <branch>` |

In jj, a bookmark does not follow new commits. Without the move, every commit after the first stays
local and the push reports `Nothing changed`. `@-` is the last finished commit after `jj commit`; if
the work is still in `@`, commit it first.

```bash
url=$(gh pr create --head <branch> --base <base> --title "<type>: <title>" \
  --body-file <scratchpad>/pr-body.md | tail -n 1)
bd update <id> --set-metadata pr="$url" --json
bd comment <id> "PR opened: $url"
```

Always pass `--head` and `--base`. In a jj co-located repo git HEAD is detached, so `gh` cannot
infer the branch and errors or prompts (UNVERIFIED: no PR was created in testing).

`gh pr create` prints the PR URL as its last line (UNVERIFIED). If
`$url` does not start with `https://`, read it back with
`NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view <branch> --json url --jq .url`.

## 3. PR to bead mapping (Step 2)

Step 2 reads two lists: open PRs (with `mergeStateStatus`: `BEHIND` = rebase, `DIRTY` = conflict)
and the last 30 merged PRs. For each in_progress bead with `pr` metadata that is in neither list,
check it directly: `gh pr view <url> --json state,mergedAt`.

For each PR, in order:

1. Bead id in `headRefName`: match `<prefix>-[a-z0-9]+(\.[0-9]+)*` with the prefix from
   `bd where --json`.
2. `Bead: <id>` line in the PR body (`gh pr view <n> --json body`).
3. `bd list --has-metadata-key pr --json -n 0`, matching the `pr` metadata to the PR URL.

No match: report the PR as untracked. Offer to create a bead for it (approval).

Confirm with `bd show <id> --json`. A PR whose bead is closed but the PR is still open: tell the
user; do not reopen automatically.

## 4. Close (Step 11c)

Only after verification passed and the PR merged (or the user accepted the work). PR still open:
leave the bead `in_progress` with its `pr` metadata, sync (section 6), and move on. A later Step 2 or
3 closes it after the merge.

```bash
bd close <id> -r "PR #<n> merged; verified: <evidence>" --suggest-next --json
```

Output is `{"closed":[...],"unblocked":[...]}`. Feed `unblocked` into Step 6.

| Refusal | Meaning | Action |
|---|---|---|
| `cannot close blocked issue` | An open blocker remains | Fix or close the blocker first. `--force` only with the user. |
| `open child issue(s)` | Epic or decomposed parent | Close the children first |

Merged PR found in Step 2 with an open bead: same close, reason `PR #<n> merged`.

## 5. Follow-up (Step 11d, approval)

| Bead source | Follow-up |
|---|---|
| `external_ref` starts with `sentry-` | Rely on `Fixes <SHORTID>`. If the user wants it now: `sentry issue resolve` per `sentry-intake.md` section 6. |
| `external_ref` is a Linear URL | Nothing. Linear is one-way (`linear-import.md` section 8). Mention the drift to the user. |
| Local only | Nothing |

## 6. Sync (Step 11e)

`bd sync --json --no-adopt` is the only default. Capture stderr too:

```bash
bd sync --json --no-adopt 2> "<scratchpad>/sync.err"; echo "exit=$?"
grep -E 'auto-merged issue|superseded' "<scratchpad>/sync.err"
```

| Result | Action |
|---|---|
| Exit 0, `.status=="ok"` and `.pushed==true` | Done. Show the user any `auto-merged issue` / `superseded` lines: a same-field edit from another writer was settled last-write-wins, and a spec or AC may have been overwritten. |
| Exit 0, `.status=="no-remote"` (`pushed:false`) | Not done. Step 0 bootstrap is incomplete: go back to the remote rows (`setup.md` section 5). |
| Exit 1 | Error (transport, auth, storage). Report it. |
| Exit 2 | Merge conflict, nothing pushed. Hard stop. Tell the user. `bd dolt pull --strategy ours\|theirs` only with their choice. |
| Exit 3 | Transient (push race), nothing pushed. Retry once with `bd sync --json --no-adopt --attempts 5`; still failing, report. |
| Exit 4 | Dirty working set is stuck; no later run will publish. Hard stop, no retry. Tell the user. Offer `bd dolt commit -m "..."` only after they inspect the pending changes. |

Plain `bd dolt push` only when the user said they are the sole writer. On a non-fast-forward
error, run `bd sync --json --no-adopt`; never retry the push alone. The first push to a remote is
approval-bounded (`setup.md` section 5). `bd sync` can adopt a Dolt remote from git origin only
with `--yes` or an interactive yes; routine syncs pass `--no-adopt` so they never make that push.

## 7. Unclaim on abandon

Work stopped without a PR (user stops the loop, any hard stop, second verification failure):

```bash
bd comment <id> "<what was done; what is left>"
bd unclaim <id> -r "<why>" --if-assignee "<me>"
```

`unclaim` clears the assignee, resets status to `open` and adds the reason as a comment (verified).
