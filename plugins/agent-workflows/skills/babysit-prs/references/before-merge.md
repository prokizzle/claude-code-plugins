# The Last Check Before a Merge (Step 5)

Run this block as one call, after the gate in `references/merge-gate.md` passed. It reads the PR again and reaches
`gh pr merge` only if nothing changed since the gate and the PR may be merged without a person. `<base>` and
`<sha>` are the `base` and the full `sha` from Step 0. Replace `--squash` with `--rebase` or `--merge` if the
repository allows only those.

```bash
export NO_COLOR=1 CLICOLOR_FORCE=0
can_write() { gh api "repos/<owner/repo>/collaborators/$1/permission" --jq .permission 2>/dev/null | grep -qxE 'admin|write'; }
may_merge() {
  local now parent author reviews approvers who
  now=$(gh pr view <number> --json state,isDraft,mergeable,statusCheckRollup,headRefOid,baseRefName --jq '
    ([.statusCheckRollup[]? | if .__typename == "StatusContext" then .state elif .status == "COMPLETED" then .conclusion else "PENDING" end
      | select(. != "SUCCESS" and . != "NEUTRAL" and . != "SKIPPED")] | length) as $open
    | "\(.state) draft=\(.isDraft) \(.mergeable) open-checks=\($open) \(.headRefOid) \(.baseRefName)"')
  [ "$now" = "OPEN draft=false MERGEABLE open-checks=0 <sha> <base>" ] || { echo "changed since the gate: $now"; return 1; }
  parent=$(gh pr list --head "<base>" --state open --json number,isCrossRepository \
    --jq '[.[] | select(.isCrossRepository | not) | "#\(.number)"] | join(" ")') || { echo "cannot read the open PRs"; return 1; }
  [ -z "$parent" ] || { echo "waits for $parent"; return 1; }

  # The author, or nothing for a fork PR.
  author=$(gh api "repos/<owner/repo>/pulls/<number>" --jq 'if .head.repo.full_name == .base.repo.full_name then .user.login else "" end') ||
    { echo "cannot read the author"; return 1; }
  [ -n "$author" ] && can_write "$author" && return 0
  # Each person's latest vote counts, and only for the commit that would be merged.
  reviews=$(gh api --paginate "repos/<owner/repo>/pulls/<number>/reviews?per_page=100") || { echo "cannot read the reviews"; return 1; }
  approvers=$(jq -rs 'add | [.[] | select(.user.type != "Bot") | select(.state != "COMMENTED" and .state != "PENDING")]
    | group_by(.user.login) | map(last) | .[] | select(.state == "APPROVED" and .commit_id == "<sha>") | .user.login' <<<"$reviews")
  while read -r who; do
    [ -n "$who" ] && can_write "$who" </dev/null && return 0
  done <<<"$approvers"
  echo "needs an approval of <sha> from a person with write access"
  return 1
}
may_merge && gh pr merge <number> --auto --squash --match-head-commit <sha>
gh pr view <number> --json state,autoMergeRequest   # what happened
```

| It prints | Report | Outcome to record |
|---|---|---|
| `changed since the gate: ...` | `🔧 Updated, not yet ready` | `updated` |
| `waits for #N` | `✅ Merge-ready`: "merge-ready, waits for #N". The base is that PR's branch, so merging would change #N. | `updated` |
| `needs an approval ...` | `✅ Merge-ready`: "needs an approval from a person with write access" | `updated` |
| `cannot read ...` | `🚫 Blocked` with that text | `skipped` |

Record `updated`, not `merge-ready`, for the two waiting cases: #N closing or a new approval does not always change
the fingerprint, and a `merge-ready` entry would be skipped. The approval must be for the current commit, so a push
or a rebase by this sweep needs a new one.
