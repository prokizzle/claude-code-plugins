# Fresh Bot Review When Stale or Missing (§ 1.9)

A bot review is **stale** when its submission timestamp predates the head commit — the findings describe code that no longer exists, and acting on them wastes a fix cycle.

```bash
HEAD_TIME=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr view $PR_NUM --json commits \
  --jq '.commits[-1].committedDate')

OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')

NO_COLOR=1 CLICOLOR_FORCE=0 gh api --paginate "repos/$OWNER_REPO/pulls/$PR_NUM/reviews?per_page=100" \
  | jq -s --arg head "$HEAD_TIME" 'add | [.[]
      | select(.user.login | test("\\[bot\\]$"))
      | {bot: .user.login, id: .id, at: .submitted_at, stale: (.submitted_at < $head)}]'
```

Two things this deliberately avoids: `gh --jq` takes exactly one argument (there is no `gh --arg`), so the variable has to reach a real `jq` process; and `gh pr view --json reviews` comes from GraphQL, which strips the `[bot]` suffix from `author.login` and returns a `PRR_…` node ID instead of the numeric review `id`. REST gives both correctly.

If a configured review bot has no review at all, or its latest review is stale, re-request it and wait before fixing:

```bash
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
NO_COLOR=1 CLICOLOR_FORCE=0 gh api -X POST "repos/$OWNER_REPO/pulls/$PR_NUM/requested_reviewers" \
  -f 'reviewers[]=<bot-login-WITH-the-[bot]-suffix>'
```

Keep the `[bot]` suffix — the requestable account is the suffixed login. `users/seer-by-sentry` 404s while `users/seer-by-sentry[bot]` resolves to a Bot account, and dropping the suffix on Copilot's login resolves to an unrelated organization.

If a bot doesn't accept a review request this way, it exposes a comment trigger instead — check that bot's own docs for the phrase rather than guessing one.

Then re-fetch via § 1.2 (in `references/gathering.md`). If the bot doesn't respond within a few minutes, proceed with what's already there and note the staleness in the § 1.10 summary — do not block the whole fix cycle on a bot.
