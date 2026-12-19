# Merge Gate

Run every check below before you call a PR merge-ready or run `gh pr merge`, with or without `--auto`. Each one must return `0`.
An empty result or an error is not `0`: the check did not run.

## 1. Unresolved review threads

**Ask GitHub, not `agent-reviews`.** When `required_conversation_resolution` is enabled on the base
branch, GitHub's own `reviewThreads` list is what gates the merge. `agent-reviews` is the right tool
for *triage* (it expands bodies and can reply and resolve), but its `--unresolved` filter never reads
the thread state. It drops a thread as soon as a person has replied to it, so a reply that was posted
without a successful resolve reads as done while GitHub still blocks the merge.

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f owner=OWNER -f name=REPO -F number=NUMBER -f query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        pageInfo { hasNextPage }
        nodes { id isResolved isOutdated path line
                comments(first: 1) { nodes { databaseId author { __typename login } body } } }
      } } } }' \
  --jq '.data.repository.pullRequest.reviewThreads
        | if .pageInfo.hasNextPage then "more than 100 threads: page through the rest first"
          else [.nodes[] | select(.isResolved | not)] | length end'
```

Not 0: drop `| length` to see what is still open. Resolve each one with
`GH_REPO=OWNER/REPO npx agent-reviews@1 --pr NUMBER --reply <databaseId> "<what was done>" --resolve`, or pass the thread's
`id` to the `resolveReviewThread` mutation.

**PR-level comments are not in this list, and that is correct.** A bot may leave a comment on the PR
instead of a review thread. `agent-reviews` returns it with `path: null`, and it cannot be resolved, so a
gate that counted it could never reach 0. Reply to it if it is actionable, but do not gate on it.

## 2. Bot `CHANGES_REQUESTED`

Run the query under "Verifying it worked" in `references/bot-review-dismissal.md`. Not 0: do the
dismissal in that file once every thread is resolved, then check again.

## 3. Human `CHANGES_REQUESTED`

**Check this explicitly.** Branch protection is not a substitute, and resolving threads does not clear a
review-level vote: only the reviewer can, by reviewing again. Without a required-approving-reviews rule
on the base branch, GitHub auto-merge merges over a human's block.

```bash
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
REVIEWS=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh api --paginate "repos/$OWNER_REPO/pulls/NUMBER/reviews?per_page=100") &&
  jq -s 'add | [.[] | select((.user.login | test("\\[bot\\]$")) | not)
              | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
         | group_by(.user.login) | map(last)
         | map(select(.state == "CHANGES_REQUESTED")) | length' <<<"$REVIEWS"
```

Read every page: GitHub returns the oldest reviews first, so the newest vote is on the last one.

Group first, then take each reviewer's latest: an `APPROVED` supersedes their earlier block, a
`COMMENTED` does not. Filtering to `CHANGES_REQUESTED` before grouping counts stale blocks.

Not 0: the PR is blocked until that person reviews again. Never dismiss the review, never merge or arm
auto-merge over it, and do not loop on it. Report it.
