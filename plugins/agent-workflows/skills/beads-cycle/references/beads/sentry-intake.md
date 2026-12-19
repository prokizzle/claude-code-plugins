# Sentry Intake

Detail for `beads-cycle` Step 0.3 and Step 11d. Never print a token.

| Available | Do |
|---|---|
| Sentry MCP server | Primary path. Calls below use its tool names without a prefix; your agent may add one. |
| `sentry-cli` only | Use the fallback in section 2. It cannot resolve or ignore an issue as section 6 needs. |
| Neither, or no Sentry project | Skip Sentry intake. Tell the user it was skipped. |

## 1. Repo to Sentry project

Try in order; stop at the first hit:

1. A line in the repo's `AGENTS.md` or `CLAUDE.md`. Monorepos need it (one repo, several projects):
   `Sentry: org=<org-slug> projects=<project-slug>,<project-slug>`. Find it with
   `grep -hE '^Sentry: org=' AGENTS.md CLAUDE.md 2>/dev/null`. Otherwise the `SENTRY_ORG` and
   `SENTRY_PROJECT` environment variables.
2. `sentry.properties`, `ios/sentry.properties`, `android/sentry.properties`: `defaults.org`,
   `defaults.project`.
3. `.sentryclirc` `[defaults] org= project=`.
4. Expo `app.json` / `app.config.*`: plugin `["@sentry/react-native/expo", {organization, project}]`.
5. DSN in code (grep `ingest(\.us)?\.sentry\.io`). The trailing number is the project id; pass it
   as `projectSlugOrId`.
6. `find_projects({ organizationSlug, query: "<repo basename>" })`. It pages 25 at a time; follow
   `nextCursor`. More than one match: ask the user.

If the user had to choose, offer to add the line from item 1 so the next run finds it. Write it only
on a yes.

Many `.sentryclirc` files hold only `[auth] token`. That is not a project mapping; keep going.
Get the org's `regionUrl` from `find_organizations` and pass it on later calls.

## 2. Fetch

Four passes per project, merged on short id:

```
search_issues({ organizationSlug, projectSlugOrId, regionUrl,
  query: "is:unresolved !issue.category:feedback", period: "14d", sort: "freq", limit: 25 })
search_issues({ ...same, sort: "user" })
search_issues({ ...same, query: "is:regressed" })      # mark these short ids regressed
search_issues({ ...same, query: "is:escalating" })     # mark these short ids escalating
```

The status line only says `unresolved`: there is no substatus in the output. The last two passes
are the only regression and escalation signal. Mark their short ids before the diff in section 4.

Output is markdown: each item is `## N. [SHORTID](url)` then title, status, users, events, first
and last seen, culprit, Seer actionability. There is no level field. Get level with a per-level
query (`level:fatal`, `level:error`) or `get_sentry_resource` on the candidates you keep.

Drop noise: level info/warning with few users, and Seer actionability `super_low` with 1 user.

Fallback (no counts, no sort): `sentry-cli issues list -o <org> -p <slug> --query "is:unresolved lastSeen:-14d" --max-rows 50`.
`-p` is required.

## 3. Priority

| bd priority | Rule |
|---|---|
| 0 | fatal with users >= 10, or `is:escalating` / `is:regressed` with users >= 10 |
| 1 | fatal with any users, or error with users >= 10 |
| 2 | error with 2-9 users, or events >= 50 |
| 3 | error with 1 user, or warning with users >= 5 |
| 4 | everything else |

Regressed: raise one level (not above 0).

## 4. Dedup (bd does not enforce it)

Prefetch once per cycle. `--all` is required: the default list hides closed beads.

```bash
bd list --all --external-contains sentry- --json -n 0 > "<scratchpad>/sentry-beads.json"
```

Match a candidate only when `external_ref` equals `sentry-<SHORTID>` exactly (upper case). The
`--external-contains` and `--desc-contains` filters are case-insensitive substrings: `WEB-IOS-2`
also matches `WEB-IOS-20`. Diff against the prefetch file in jq:

```bash
jq --arg r "sentry-<SHORTID>" '[.[] | select(.external_ref == $r)]' "<scratchpad>/sentry-beads.json"
```

Also check Linear-backed beads that already cite the issue, then re-filter on a word boundary:

```bash
bd list --all --desc-contains <SHORTID> --json -n 0 \
  | jq --arg id "<SHORTID>" '[.[] | select((.description // "") | test("(^|[^A-Za-z0-9-])" + $id + "($|[^A-Za-z0-9-])"))]'
```

| Existing bead | Action |
|---|---|
| None | Candidate for create |
| Open | Update priority if the rule above changed it (`bd priority <id> <n>`) |
| Closed, short id in the `is:regressed` pass | `bd reopen <id> -r "Sentry regression <SHORTID>"`, then `bd label add <id> triage`. Do not create a new one. |
| Closed, not in the `is:regressed` pass | Skip |
| Linear bead cites it | Skip create. `bd label add <id> sentry` and note the short id. |

## 5. Create (approval)

Show the candidate table (short id, title, users, events, level, proposed priority). On a yes:

```bash
# project epic, keyed on an exact external ref (titles match as substrings)
bd list --all -t epic --external-ref sentry-project:<slug> --json
bd create "Sentry: <slug>" -t epic -l sentry --external-ref sentry-project:<slug> --actor "<me>" --json   # only if 0
# 1 result: the parent id is .[0].id. More than 1: stop and report.

# right before each create: exact check, must print 0
bd list --all --external-ref sentry-<SHORTID> --json | jq length
bd create "<Sentry title>" -t bug -p <0-4> --parent <sentry-epic> --no-inherit-labels \
  --external-ref sentry-<SHORTID> -l sentry,sentry-<slug>,triage \
  -d "<url>
Numeric id: <id>
Culprit: <culprit>
Users: <n>  Events: <n>  Level: <level>
First seen: <date>  Last seen: <date>" \
  --actor "<me>" --json
```

`search_issues` output has no numeric id. Get it from
`get_sentry_resource({ resourceType: "issue", organizationSlug, resourceId: "<SHORTID>" })`; the
exact field name in that output is UNVERIFIED, so inspect it. `--set-metadata` is an `update` flag.
Store the numeric id after create (`sentry-cli issues resolve -i` takes it):
`bd update <id> --set-metadata sentry_id=<numeric> --json`.

Keep the short id in upper case: `sentry-WEB-IOS-20`.

The `triage` label puts every new or regressed Sentry bead in `beads-triage` Tier 1, the same
queue as Linear triage imports, so `beads-cycle` Step 1 clears them before the cycle continues.

Call `analyze_issue_with_seer` only for P0/P1 beads or on request. It takes minutes. Paste the
root-cause summary into `--design` with `bd update <id> --design "..."`.

## 6. Close the loop (Step 11d, approval)

Preferred: the PR body has `Fixes <SHORTID>`. With the Sentry GitHub integration, Sentry resolves
the issue when a release with that commit ships. Nothing else to do.

Manual, after the bead closes and the user agrees:

```
update_issue({ organizationSlug, issueId: "<SHORTID>", regionUrl,
  status: "resolvedInNextRelease", reason: "Fixed in <bead-id> / <PR url>" })
```

Closed as won't-fix: `status: "ignored"`, `ignoreMode: "untilEscalating"`.

Use MCP `update_issue` with `status: "resolvedInNextRelease"`. There is no verified CLI
equivalent: `sentry-cli issues resolve -n` is a selector ("Only select issues in the next
release"), not "resolve in next release". Without MCP, tell the user and stop.
