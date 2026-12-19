# Holds: When a Person Asks to Wait

GitHub merges over a comment that says "don't merge yet", and over an approval that says "LGTM, but not before the
migration ran". A person's words are the only sign of such a hold, so read them before anything can merge.

This prints what people wrote on the PR, oldest first: PR-level comments, review texts and inline comments.

```bash
export NO_COLOR=1 CLICOLOR_FORCE=0
people() { gh api --paginate "repos/<owner/repo>/$1?per_page=100" --jq '.[] | select(.user.type != "Bot" and (.body // "") != "")
  | {at: (.submitted_at // .created_at), by: .user.login, body: .body[:600]} | tojson'; }
{ people issues/<number>/comments && people pulls/<number>/reviews && people pulls/<number>/comments && echo READ; } | sort
gh pr view <number> --json autoMergeRequest --jq '"auto-merge enabled at: \(.autoMergeRequest.enabledAt // "off")"'
```

No `READ` line means a read failed. Treat that as a hold with the reason `could not read the comments`, but do not
turn auto-merge off for it.

**A hold** is a person asking to wait, naming a condition that is not met yet, or asking for a product or design
decision. A request for a change that this sweep can make is not a hold. If you cannot tell, it is a hold.

**A hold is settled** when one of these happened after it:
- the same person, or one with write access, wrote that it may be merged, or answered the open question
- its condition is met, and you can see that yourself
- auto-merge was turned on. This skill never does that while a hold is open, so a person did.

**When a hold is open:**
1. If auto-merge is on, run `gh pr merge <number> --disable-auto` and say so in the report.
2. Steps 1-4 may still run, but never run the merge command.
3. Record the outcome `blocked` and report `blocked: <person> asked to wait: <one line>`. Do not reply to the comment.
