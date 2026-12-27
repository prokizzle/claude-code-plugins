# Sentry Intake

Detail for `beads-cycle` Step 0.3 and Step 11d. Never print a token.

Everything here uses the Sentry CLI (`sentry`, <https://cli.sentry.dev>), version 4 or later, not the older
`sentry-cli`. Check with `sentry --version` and `sentry auth status`. If it is missing, too old or signed out, skip
Sentry intake and tell the user. Do not install it or sign in unasked.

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
5. DSN in code (grep `ingest(\.us)?\.sentry\.io`). In such a repo, `sentry project list --json --fields slug,name`
   finds the project from the DSN itself.
6. `sentry project list <repo basename> --json --fields slug,name` searches all your organizations. More than one
   match: ask the user.

If the user had to choose, offer to add the line from item 1 so the next run finds it. Write it only
on a yes.

Many `.sentryclirc` files hold only `[auth] token`. That is not a project mapping; keep going.

## 2. Fetch

Two passes per project, merged on short id:

```bash
F=id,shortId,title,culprit,level,substatus,userCount,count,firstSeen,lastSeen,permalink
Q='is:unresolved !issue.category:feedback'
sentry issue list <org>/<project> -q "$Q" -t 14d -s freq -n 25 --fresh --json --fields "$F"
sentry issue list <org>/<project> -q "$Q" -t 14d -s user -n 25 --fresh --json --fields "$F"
```

The issues are in `.data`, and `count` is a string. `substatus` is `regressed` or `escalating` for the issues that
sections 3 and 4 treat differently. They can be missing from the top 25, so also run the first command with `-q 'is:regressed'` and with `-q 'is:escalating'`.

Drop noise: level info or warning with few users.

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

`id` in the output of section 2 is the numeric id. `--set-metadata` is an `update` flag, so store it after the
create: `bd update <id> --set-metadata sentry_id=<numeric> --json`.

Keep the short id in upper case: `sentry-WEB-IOS-20`.

The `triage` label puts every new or regressed Sentry bead in `beads-triage` Tier 1, the same
queue as Linear triage imports, so `beads-cycle` Step 1 clears them before the cycle continues.

Run `sentry issue explain <org>/<SHORTID>` (Seer) only for P0/P1 beads or on request. It takes minutes. Paste the
root-cause summary into `--design` with `bd update <id> --design "..."`.

## 6. Close the loop (Step 11d, approval)

Preferred: the PR body has `Fixes <SHORTID>`. With the Sentry GitHub integration, Sentry resolves
the issue when a release with that commit ships. Nothing else to do.

Manual, after the bead closes and the user agrees:

```bash
sentry issue resolve <org>/<SHORTID> --in @next --reason "Fixed in <bead-id> / <PR url>"
```

Closed as won't-fix, also with the user's agreement: `sentry issue archive <org>/<SHORTID> --until escalating`.

`--reason` posts a comment on the Sentry issue, so show its text when you ask.
