# Thread Resolution, Bot Dismissal and the Merge Gate

### 3.4 Resolve ALL Threads You Addressed (bot and human)

> **Critical**: Open review threads block auto-merge regardless of whether the issue was fixed, deferred, or commented on. Every thread you acted on — bot **and** human — must be closed before the PR can auto-merge. The § 3.6 gate checks all authors, so resolving only bot threads leaves it permanently red.

Reply to each thread with the fix summary and resolve it — this closes the thread and leaves an audit trail:

```bash
# For each comment ID collected in Phase 1 — every bot author (Copilot included) AND
# every human comment you fixed. Deferred human comments are handled in § 3.5 Step B.
npx agent-reviews --pr $PR_NUM --reply <COMMENT_ID> "Fixed in <SHA>" --resolve

# For deferred issues, use a descriptive message:
npx agent-reviews --pr $PR_NUM --reply <COMMENT_ID> "Deferred to <bead-id>" --resolve
# with no bead (see § 3.5 Step A): "Deferred (<allowed reason>), see the PR summary comment"
```

Loop over all collected comment IDs. Do not filter by "fixed only" — resolve all of them.

**Fallback** (if `agent-reviews` unavailable — e.g., you have thread node IDs from GraphQL instead of numeric comment IDs): use the GraphQL mutation directly:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}' -f threadId="$THREAD_ID"
```

### 3.4.1 Dismiss Bot Change Requests

After resolving all review threads in 3.4, clear any review-level `CHANGES_REQUESTED` vote left by
a **bot**. Follow `references/bot-review-dismissal.md`.

Two hard rules from that reference, restated because they are easy to get wrong: dismiss only
after every thread is resolved, and never dismiss a **human** `CHANGES_REQUESTED` review.

### 3.5 Record Deferred Items and Resolve Their Threads

**Deferral is a last resort.** A deferred "tech debt" item rarely gets paid down — every deferral is a small bet that the right code can land later, and the cumulative loss is bad practice. Default to fixing properly via § 2.4.1 (escalate to refactor), not to filing.

**Allowed deferral reasons (narrow list):**

- The user explicitly chose to skip this issue in the Phase 1.10 confirmation
- The change requires a **product or design decision** that engineering can't make unilaterally (not "this is risky" — that's a refactor-with-tests problem; only genuine product/UX choices)
- An **external blocker** prevents the fix in this session (missing credentials, third-party API outage, dependency on an unreleased upstream version)

**Disallowed deferral reasons (these now trigger the refactor in § 2.4.1):**

- "Requires broader refactor" → do the refactor
- "Out of scope for this PR" → expand the scope, update the PR description
- "Too risky" → add behavior-preservation tests and do it

For every requested change that legitimately falls under the allowed list above, do both steps — in order:

#### Step A: Record the deferral

Deferrals go to beads (`bd`) when the repo uses it, never to Linear. Linear is a one-way import into beads.

Check that beads is in use: `command -v bd && bd where --json | jq -e 'has("prefix")'`.

| Result | Action |
|---|---|
| Both succeed | Create a bead per deferral, as below. |
| `bd` is installed but the repo is not set up | Ask the user whether to set it up now. Yes: run Step 0 of the `beads-cycle` skill, then create the beads. If that skill is not installed, fetch it with `npx skills use prokizzle/claude-code-plugins@beads-cycle`. No: treat as the row below. |
| `bd` is not installed | Create no bead. Put each deferral's full context (the sections of the bead description below) in the § 3.3 summary comment, mark it `⏭️ Deferred → untracked (<allowed reason>)`, then go to Step B. |

Key each bead on the review thread so a re-run does not file it twice. For a source with no thread
(CI, deploy), use the check name or comment id in place of `$THREAD_ID`.

```bash
KEY="pr-$PR_NUM-$THREAD_ID"
# exact match, closed beads included: 0 = create; 1 = reuse .[0].id
bd list --all --external-ref "$KEY" --json | jq length

bd create "PR #$PR_NUM: [issue summary]" -t task -p 3 -l tech-debt,triage \
  --external-ref "$KEY" \
  -d "$(cat <<'EOF'
## Context
From PR #<PR_NUM> review — this issue was identified but deferred.

**Source:** [<bot name>|Copilot|Human(@name)|CI|Deploy]
**File:** `path/to/file.ts:42`
**Original comment:** [paste the review comment or error message]

## Why Deferred
[Must be one of the allowed reasons above: user explicitly skipped it in Phase 1.10 /
 requires a product or design decision / external blocker — name which, and why.
 "Out of scope", "requires broader refactor", and "too risky" are NOT valid here —
 those trigger the refactor in § 2.4.1 instead of a ticket.]

## Root-Cause Diagnosis
[From Phase 2.1 reasoning analysis — what the actual problem is]

## Suggested Fix
[From the reviewer's suggestion or the agent's diagnosis]
EOF
)" \
  --actor "$(git config user.name)" --json | jq -r .id
```

The `triage` label marks the bead for the `beads-triage` and `beads-cycle` skills, if you use them: the next
`beads-cycle` run gives it acceptance criteria and an epic. `bd create` returns one object; `bd list` returns an array.

After the last create, sync once: `bd sync --json --no-adopt`. Exit 3 is transient: retry once.
Exit 4: report it and keep going; the beads are saved locally.

**Every deferred requested change MUST get a bead**, or an untracked entry in the summary comment when beads is
not in use. No silent skips.

Record the bead id in the § 3.3 summary comment's **Status** column as `⏭️ Deferred → <bead-id> (<allowed reason>)`.

#### Step B: Resolve the thread

After recording the deferral, resolve the GitHub review thread so it does not block auto-merge:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}' -f threadId="$THREAD_ID"
```

The thread resolution in step 3.4 covers all bot threads in bulk — this step ensures deferred human reviewer threads are also resolved once they are recorded.

### 3.6 Final Merge-Gate Verification

Before declaring the PR fix complete, verify zero unresolved comments remain. Do not rely on having run the triage correctly — confirm it:

```bash
# Must return 0. Filter to RESOLVABLE comments first — see below.
REMAINING=$(npx agent-reviews --pr $PR_NUM --unresolved --json)
echo "$REMAINING" | jq '[.[] | select(.path != null)] | length'
```

**Exclude comments that cannot be resolved.** A bot may leave a **PR-level** comment rather than a
review thread. It comes back with `path: null` and `line: null`, and `--resolve` on it reports
`Thread resolution skipped (not a review comment thread)` while it still counts as unresolved. A gate
keyed on the raw count can therefore never reach 0, and the instruction below loops back to 3.4
forever. Reply to such a comment if it says something actionable, but do not gate on resolving it.

If the filtered count is > 0: loop back to 3.4 for those specific comments. Do not post the fix
summary or tell the user the PR is ready until it returns 0.

Note the distinction: the **gathering** calls in Phase 1 deliberately do *not* filter — they must
surface every comment, including PR-level ones, so you can act on them. Only the terminating gates
filter, and only because resolving is impossible there.

Also verify no blocking bot review slipped through:

```bash
OWNER_REPO=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh repo view --json nameWithOwner --jq '.nameWithOwner')
NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/$OWNER_REPO/pulls/$PR_NUM/reviews" \
  --jq '[.[] | select(.user.login | test("\\[bot\\]$"))
              | select(.state == "APPROVED" or .state == "CHANGES_REQUESTED")]
         | group_by(.user.login) | map(last)
         | map(select(.state == "CHANGES_REQUESTED")) | length'
```

Group first, then take each bot's latest review, then keep only the ones still
`CHANGES_REQUESTED` — the same shape as the dismissal in 3.4.1, and for the same reason. Counting
every historical `CHANGES_REQUESTED` without grouping means a bot that later approved still reads as
blocking, the gate never returns 0, and the instruction below sends you back to 3.4.1 to re-dismiss a
review that is not blocking anything. That is an infinite loop.

If > 0: re-run the dismissal from 3.4.1.

**PR is ready to merge only when both checks return 0/`[]`.**
