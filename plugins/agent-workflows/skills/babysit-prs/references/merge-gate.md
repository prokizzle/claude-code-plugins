# Merge Gate (Step 5)

**Ask GitHub, not `agent-reviews`.** When `required_conversation_resolution` is enabled on the base
branch, GitHub's own `reviewThreads` list is what gates the merge. `agent-reviews` is the right tool
for *triage* — it expands bodies and can reply and resolve — but it is not authoritative for
*gating*, and the two do disagree:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f query='
{ repository(owner:"OWNER", name:"REPO") {
    pullRequest(number: NUMBER) {
      reviewThreads(first: 100) {
        nodes { isResolved isOutdated path line
                comments(first: 1) { nodes { databaseId author { login } body } } }
      } } } }' \
  --jq '[.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved == false)] | length'
# must be 0 to proceed
```

Drop the `--jq` filter to see the bodies and `databaseId`s of whatever is still open, then hand those
ids to `agent-reviews --reply <id> --resolve` in Step 2.

**Do not arm while a review-producing check is still pending.** A bot review that lands *after* the
gate runs creates an unresolved thread on an already-armed PR. With
`required_conversation_resolution` on, that PR sits `BLOCKED` forever while every signal the sweep
knows how to query reads green — the loop reports "merge-ready, holding on checks" indefinitely and
never surfaces a reason. This gate therefore requires `gh pr checks` to show no `pending` bucket.

**Requires, not waits for.** If any check is still `pending`, end this PR's pass as `updated` and
move on; the next sweep runs the gate against a settled rollup. Do not idle here — that is the
polling this skill's Cost Discipline section forbids.

**PR-level comments are still excluded, and this query excludes them for free.** A bot may leave a
comment on the PR rather than a review thread; `agent-reviews` returns it with `path: null` and
`--resolve` reports `Thread resolution skipped (not a review comment thread)` while it still counts
as unresolved. `reviewThreads` never contains those, so no filter is needed. Reply to such a comment
if it is actionable, but do not expect resolving it to clear anything. Real examples safe to ignore
for gating: a bot announcing it is not enabled for the account, or a run-status summary.

**Gating only.** The triage fetches in Step 2 deliberately stay on `agent-reviews` and unfiltered:
they must surface every comment, PR-level ones included, so you can act on them.

If any unresolved threads remain, loop back to Step 2 for those specific comments.

## Human `CHANGES_REQUESTED` check

**Check this explicitly** — branch protection is
not a substitute, and resolving comment threads does NOT clear a review-level vote (only the
reviewer re-reviewing does). Without a required-approving-reviews rule on the base branch, GitHub
auto-merge will happily merge over a human's block:
```bash
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/$OWNER_REPO/pulls/<number>/reviews" \
  --jq '[.[] | select((.user.login | test("\\[bot\\]$")) | not)
              | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
         | group_by(.user.login) | map(last)
         | map(select(.state == "CHANGES_REQUESTED")) | length'   # must be 0
```
Group first, then take each reviewer's latest — an APPROVED supersedes their earlier block, a
COMMENTED does not. Filtering to CHANGES_REQUESTED before grouping counts stale blocks.

If non-zero: mark the PR `blocked: human CHANGES_REQUESTED awaiting re-review` and do NOT arm
auto-merge. This is the one blocker the sweep can never clear on its own.
