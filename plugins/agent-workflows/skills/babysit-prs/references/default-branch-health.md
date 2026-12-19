# Default-Branch Health (Step 0.2)

Every other step here is keyed on an open PR. A workflow that fails on a **push to the default
branch** therefore cannot be seen by any of them: that failure happens *after* the PR closes,
which is exactly when the sweep stops looking. Without this step the report reads "all clean"
while the default branch is red.

Not hypothetical. A repo-restructure PR merged with every PR check green, and the post-merge
push failed — the merge commit's first parent made a freshly imported directory look newly
added, so a path-filtered linter re-linted the entire import. Two merges in a row were babysat
and neither surfaced it; it was found by someone reading the Actions tab by hand.

Run this **every sweep, before the PR loop, and even when there are no open PRs.** Zero open PRs
is precisely the case where the rest of the sweep has nothing to say and the branch can still be
broken.

```bash
DEFAULT=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json defaultBranchRef --jq '.defaultBranchRef.name')

# The branch name goes in a URL PATH segment, so a default branch containing a slash
# (`releases/v1`) would otherwise split the path and 404.
DEFAULT_ENC=$(jq -rn --arg b "$DEFAULT" '$b|@uri')
HEAD_SHA=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/{owner}/{repo}/commits/$DEFAULT_ENC" --jq '.sha' 2>/dev/null)

# Bail rather than query with an empty SHA. `gh run list --commit ""` does not match nothing
# as you might expect — it matches EVERYTHING, so the reduction below would then report the
# latest failure of each workflow across arbitrary unrelated commits as a failure on the
# current head. Measured, not assumed. Either way the step must say it could not check rather
# than imply nothing is wrong.
if [ -z "$DEFAULT" ] || [ -z "$HEAD_SHA" ]; then
  echo "::notice::default-branch health skipped — could not resolve $DEFAULT@HEAD"
else
  # --commit filters SERVER-side, so `--limit` applies to runs for this commit rather than to
  # the branch's recent history. Filtering client-side after `--limit 40` let a busy branch
  # push the failing run outside the window, and the filter then returned [] — a green report
  # for a red branch. Full SHA required; a short one matches nothing, silently.
  #
  # --branch as well as --commit: a SHA can be pointed at by more than one branch (after a
  # fast-forward, say), and without this a failure from some other branch's push run would be
  # reported as a failure on the default branch.
  RUNS=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh run list \
    --commit "$HEAD_SHA" --branch "$DEFAULT" --event push --limit 100 \
    --json workflowName,workflowDatabaseId,headSha,conclusion,status,createdAt,url 2>/dev/null)

  # `gh` prints nothing when it errors. jq 1.7.1 tolerates empty input (exit 0, no output),
  # so this is belt-and-braces rather than a fix for a reproduced failure — but it makes the
  # empty case explicit instead of resting on the jq build that happens to be installed.
  [ -n "$RUNS" ] || RUNS='[]'

  # Latest run per workflow: a workflow can be re-run, and an earlier failure superseded by a
  # later success is not news.
  #
  # Grouped by workflowDatabaseId, NOT workflowName. The name is a display label and two
  # workflow files may carry the same one — group by it and the workflow with the newer
  # successful run swallows the other's failure on the same head. The name is kept for
  # reporting, since an id means nothing to the reader.
  #
  # The `// .workflowName` fallback is defensive rather than a fix for something observed: a
  # null id has not been seen in practice, including for GitHub's own dynamic workflows, which
  # do carry ids. But jq's group_by would collapse every null into ONE group and report only
  # the newest of them, hiding the rest — so the fallback keeps a null no worse than grouping
  # by name, which is where this started.
  printf '%s' "$RUNS" | jq '
      group_by(.workflowDatabaseId // .workflowName) | map(sort_by(.createdAt) | last)
      | map(select(.status == "completed"
                   and .conclusion != "success"
                   and .conclusion != "skipped"
                   and .conclusion != "neutral"))'
fi
```

**Auto-action rules:**

- **Empty result** — say nothing. This is the normal case and does not belong in the report.
- **Any run returned** — report under `🔴 Default branch red` with the workflow name, the head
  SHA and the run URL. **Report only; do not fix.** A red push run usually needs a revert or a
  forward-fix PR, and choosing between those has a far larger blast radius than anything else
  the sweep does on its own. It is not a peer of "rebase a branch" or "reply to a bot", and it
  is deliberately excluded from the auto-actions list in `SKILL.md`.
- **Still `in_progress` or `queued`** — not a failure. The `status == "completed"` filter drops
  it; let the next sweep judge it.
- **The `gh run list` call fails** (Actions disabled, no permission) — skip silently. A repo
  without CI must not emit a red bucket every sweep.

This step is read-only and cheap: one `gh repo view`, one `gh api`, one `gh run list`. It runs
unconditionally and is never skipped by the Step 0.5 skip gate, which governs per-PR work only.
