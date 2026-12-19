# Dismissing Bot `CHANGES_REQUESTED` Reviews

A review-level `CHANGES_REQUESTED` vote is distinct from individual comment threads. It blocks
merge even when every thread is resolved, so it has to be cleared separately — after the threads,
never before.

## Use the REST reviews endpoint

Do **not** read reviews via `gh pr view --json reviews`. Two independent reasons, either one fatal:

- `gh pr view` sources from GraphQL, whose `author.login` has the `[bot]` suffix **stripped**
  (`copilot-pull-request-reviewer`, not `copilot-pull-request-reviewer[bot]`). A `[bot]$` filter
  matches nothing, so the dismissal silently no-ops.
- `gh pr view`'s `.id` is a GraphQL node ID (`PRR_kwDO…`), which 404s against the REST dismissals
  path. REST returns the numeric `id` that path requires.

```bash
PR_NUM=<number>
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
SHA=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view "$PR_NUM" --json headRefOid --jq '.headRefOid[:7]')

# Every page: GitHub returns the oldest reviews first.
REVIEWS=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh api --paginate "repos/$OWNER_REPO/pulls/$PR_NUM/reviews?per_page=100") &&
  jq -s 'add | [.[]
         | select(.user.login | test("\\[bot\\]$"))
         | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
        | group_by(.user.login) | map(last)
        | map(select(.state == "CHANGES_REQUESTED")) | .[].id' <<<"$REVIEWS" \
| while read -r REVIEW_ID; do
    NO_COLOR=1 CLICOLOR_FORCE=0 gh api -X PUT "repos/$OWNER_REPO/pulls/$PR_NUM/reviews/$REVIEW_ID/dismissals" \
      -f message="All review comments addressed in $SHA"
  done
```

Group first, then take each bot's latest review, then keep only the ones still
`CHANGES_REQUESTED`. Filtering to `CHANGES_REQUESTED` *before* grouping would resurrect a block a
later `APPROVED` already cleared, and try to dismiss a review GitHub no longer treats as blocking.
A `COMMENTED` review does not clear a block, which is why it is excluded from the grouping set.

## Rules

- **Never dismiss a human `CHANGES_REQUESTED` review.** Those clear only when the person
  re-reviews; dismissing one silently removes a real reviewer's block.
- Dismiss only *after* every comment thread is resolved. The dismissal is the last act, not a
  shortcut around the threads.
- No matching bot review is the normal case — skip silently, it is not an error.

## Verifying it worked

```bash
PR_NUM=<number>
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
REVIEWS=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh api --paginate "repos/$OWNER_REPO/pulls/$PR_NUM/reviews?per_page=100") &&
  jq -s 'add | [.[] | select(.user.login | test("\\[bot\\]$"))
              | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
         | group_by(.user.login) | map(last)
         | map(select(.state == "CHANGES_REQUESTED")) | length' <<<"$REVIEWS"
```

Must return `0` before the PR is treated as merge-ready.

Note this uses the **same grouping** as the dismissal above, and must. A flat count of every
historical `CHANGES_REQUESTED` reports a bot as blocking after it has already approved, so the check
never reaches `0` and whatever loop depends on it never terminates.
