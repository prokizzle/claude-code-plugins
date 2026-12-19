# Linear Import and Re-sync

Detail for `beads-cycle` Step 0.1. Skip this file if the repo has no Linear team. Pull behaviour verified against bd v1.3.0 (`bd linear`) with
read-only Linear calls. Push was not tested.

## 1. Auth

bd reads `LINEAR_API_KEY` (or `LINEAR_OAUTH_CLIENT_ID` + `LINEAR_OAUTH_CLIENT_SECRET`). Keep the key
in the environment, never in `.beads/config.yaml`, never in output.

`linear-cli` is optional. The import itself (`bd linear`) needs only the key. Without `linear-cli`:
skip the commands here that use it, ask the user which issues are in triage, Todo and the active
cycle, and say which labels were not set.

No key in env and no `linear-cli`: ask the user to set `LINEAR_API_KEY`. Never ask them to paste it
in the chat. No key in env but `linear-cli` is signed in: reuse its OAuth token. Refresh it first so
it is not expired. The path below is for macOS:

```bash
linear-cli auth status
export LINEAR_API_KEY=$(awk -F'"' '/^access_token/{print $2}' ~/Library/Application\ Support/linear-cli/config.toml)
bd linear teams          # smoke test; lists team names and UUIDs
```

Whether `linear-cli auth status` refreshes an expired token is UNVERIFIED. If `bd linear teams`
returns an auth error, run any `linear-cli` read command, then re-export.

## 2. Scope to one team

`--team` takes a team **UUID** from `bd linear teams`, not the key. A parent team UUID can return
issues from many sub-teams, often many times more than you want. Pick the narrowest team that matches the repo
and confirm with the user. Persist it in the first import itself. `bd linear pull <ID>` and bare
`bd linear sync --pull` have no `--team` flag and fail with `Error: no Linear team ID configured`
until it is set:

```bash
bd config set linear.team_id <uuid>
```

Optional extra scope: `bd config set linear.project_id <uuid>` (filters what is pulled; it does not
create epics).

## 3. Has the import already happened?

```bash
bd config get linear.team_id --json | jq -r .value     # "" = not set
bd list --all --external-contains linear.app/ --json -n 0 | jq length
bd linear status
```

Imported before = the stored `linear.team_id` equals the team the user wants **and** the count is
non-zero. Read the value from `--json`: plain `bd config get` prints `linear.team_id (not set)` and
exits 0 when unset (verified), so never test its text. A different or empty team id is a first import for that team: dry-run and approval
again (a parent team can pull many times more issues). `bd linear status` showing
`Last Sync: Never` after a real pull is a known display bug; trust the count.

## 4. First import (approval)

```bash
bd linear sync --pull --team <uuid> --dry-run --json | sed -n '/^{/,$p' | jq .stats
```

With `--json`, stdout starts with the text line `Acquiring sync lock...`; strip it before `jq`.
Stats keys: `created`, `updated`, `skipped`, `pulled`, `pushed`, `conflicts`, `errors`. There is no
dependency count. Show `created`, `updated` and `skipped`. On a yes:

```bash
bd linear sync --pull --team <uuid>
bd config set linear.team_id <uuid>
```

Optional flags: `--relations` imports blocks/related links (adds `blocks` edges, which change
`bd ready`); `--milestones` turns project milestones into epics (see `epics.md`). `--state open`
skips closed history but makes velocity comparables thinner; default `all` is better for capacity.

**Always pass `--pull`.** `bd linear sync` with no direction pulls and then pushes local beads to
Linear.

## 5. Re-sync each cycle (no prompt)

```bash
bd linear sync --pull
```

Idempotent: a rerun created 0 new beads in testing. After any non-dry-run sync bd stores a
last-sync time; later pulls fetch only issues updated in Linear since then.

- A bead you deleted locally is not re-pulled until it changes in Linear. Force one with
  `bd linear pull ENG-12`. (`bd linear pull` takes identifiers or bead ids, not URLs.)
- Local edits newer than the last sync are not overwritten on pull; the conflict step uses newest
  wins. `--prefer-local` / `--prefer-linear` override.
- There is no verified flag to force a full re-pull.

After **every** pull, first or re-sync, run the triage and state labelling in section 7 and the
duplicate check in section 6.

## 6. How dedup works

bd matches a Linear issue to a bead by `external_ref`, in this order:

1. Exact match on the canonical URL `https://linear.app/<workspace>/issue/<ID>` (no slug).
2. The identifier parsed from any local `external_ref` that contains `linear.app/` and `/issue/`.
3. Local bead id.

bd has **no uniqueness constraint** on `external_ref`. `bd create --external-ref <same url>` and
`bd import` both create duplicates. A bare `ENG-12` ref is not recognised; the next pull would
duplicate it.

bd stores no Linear UUID, so dedup does not survive an identifier change. An issue moved to another
team, or a renamed team key, comes back as a new bead (`ENG-12` and `WEB-12` both exist). Expect
this after a move or rename.

### Rules

- Let `bd linear sync --pull` create Linear-backed beads. Do not hand-create them.
- Never use `bd import` for Linear data. It upserts by bead id only.
- If you must create one by hand (bd linear unavailable): canonical URL only, check first.

```bash
# canonical: strip the slug after /issue/<ID>
url=$(linear-cli issues get ENG-12 --output json --compact | jq -r .url | sed -E 's#(/issue/[A-Z0-9]+-[0-9]+).*#\1#')
bd list --all --external-ref "$url" --json | jq length    # must be 0 before create
bd create "<title>" --external-ref "$url" -p <0-4> -t <type> -l <labels> --actor "<me>" --json
```

### Find existing duplicates

Group by the identifier parsed from the ref, and include bare refs with no `/issue/`:

```bash
bd list --all --json -n 0 \
  | jq -r '[.[] | select(.external_ref != null)
      | .key = (.external_ref | capture("(?<k>[A-Z][A-Z0-9]*-[0-9]+)$|/issue/(?<u>[A-Z][A-Z0-9]*-[0-9]+)") | (.u // .k))
      | select(.key != null)]
    | group_by(.key)[] | select(length>1) | [.[0].key, (map(.id)|join(","))] | @tsv'
bd find-duplicates --json        # catches same-title pairs, e.g. after an issue move
```

From `find-duplicates`, keep only pairs where both beads have a `linear.app` external ref, and group
by title. Sentry refs (`sentry-<SHORTID>`) also match the identifier pattern; ignore groups whose
refs start with `sentry-`.

Show duplicates to the user. On approval, keep the bead with the current identifier (after a move)
or the oldest (otherwise). Move the extra bead's parent, labels, acceptance criteria and cycle label
to the kept bead, then `bd duplicate <extra> --of <keep>`.

## 7. Field mapping on pull

| Linear | bead |
|---|---|
| Priority 0 none / 1 urgent / 2 high / 3 medium / 4 low | 4 / 0 / 1 / 2 / 3 |
| State type backlog, unstarted | `open` |
| State type started | `in_progress` |
| completed, canceled | `closed` |
| triage, anything unmapped | `open` |
| Labels | Copied as labels |
| Label mapped by `linear.label_type_map.<label>` | `issue_type` (default task) |
| Sub-issue parent | `parent-child` dependency |
| Assignee | email, else name |
| Project | **Not mapped.** See `epics.md`. |
| Estimate, cycle | Not mapped |

Linear triage arrives as plain `open`, and Todo and Backlog both arrive as `open`. After every pull:

```bash
# Issues in a triage-type state. `triage list` alone returns "unassigned, no project" issues,
# mostly Backlog (verified), so filter on its .state.type.
linear-cli triage list --team <KEY> --output json --compact --no-pager --all \
  | jq -r '.[] | select(.state.type=="triage") | .identifier'

# State name -> type map. Output is an object {"statuses":[...]}, not an array (verified).
linear-cli statuses list --team <KEY> --output json --compact --no-pager \
  | jq '[.statuses[] | {(.name): .type}] | add'

linear-cli issues list --team <KEY> --output json --compact --no-pager --fields identifier,state --all
```

- Identifiers from the first command whose bead lacks `triage` and has not been triaged yet:
  `bd label add <ids...> triage`. Never label the rest of `triage list`: they are not in triage.
- `issues list` returns only `state.name`, even when `--fields` names the state type (verified).
  Map the name to a type with the `statuses list` map. Type `unstarted`: label `linear:todo`.
  Type `backlog`: label `linear:backlog`. Remove the other label when it changes.
- Linear cycle membership is not returned by `issues list --fields`; see `cycle-planning.md`
  section 2 for mirroring the active Linear cycle.

## 8. One-way: never write back

Linear is a one-way import source. After import, beads is the source of truth for status,
specs, estimates and comments. Never write to Linear from this skill:

- No `bd linear sync --push`, and no bare `bd linear sync` (it pushes too). Push is UNVERIFIED and
  can create Linear issues from every local bead, Sentry beads included.
- No `linear-cli issues update`, `issues close`, `done` or `issues comment`.
- No `Fixes`/`Closes`/`Resolves <LINEAR-ID>` in a PR body or commit message. Linear's GitHub
  integration would move the issue. Cite it as plain text: `Linear: ENG-12`.

Read-only `linear-cli` calls (auth status, list, get, statuses, sprint) stay allowed.

A closed bead and a still-open Linear issue is expected drift. The next `--pull` does not reopen a
bead unless Linear changed the issue after the last sync (newest wins, section 5). On a conflicting
edit, keep beads authoritative with `--prefer-local`. Tell the user when Linear drifts so they can
update it by hand if they want.
