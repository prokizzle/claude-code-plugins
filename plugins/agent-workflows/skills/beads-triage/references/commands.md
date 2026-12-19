# Triage Commands

Detail for `beads-triage`. Verified against bd v1.3.0 in a scratch repo unless marked UNVERIFIED.
Pass `--json` on reads and `--actor "<me>"` on writes. `<me>` is `git config user.name`.

## 1. Read the queue

Tier 1: must clear before a cycle continues. Same set as `beads-cycle` Step 1.

```bash
bd list -s open -l triage --exclude-type epic,milestone --json -n 0
bd list -s open --no-labels --exclude-type epic,milestone --json -n 0
```

Tier 2: spec gaps. Open work beads with no acceptance criteria, no description or no parent epic.
Fetch full rows; never pass `--brief` here, it blanks the text fields.

```bash
bd list -s open --exclude-type epic,milestone --exclude-label needs-spec --json -n 0 \
  | jq '[.[] | select(((.acceptance_criteria // "") == "") or ((.description // "") == "") or (.parent == null))
        | {id, title, issue_type, priority, labels, parent, external_ref, created_at}]'
bd lint --json        # per-type missing sections; bugs also need "## Steps to Reproduce"
```

Merge both tiers on `id`. Tag each row with its source from `external_ref`:

| `external_ref` | Source |
|---|---|
| contains `linear.app/` and `/issue/` | Linear (identifier after `/issue/`) |
| starts with `sentry-` | Sentry (short id after `sentry-`) |
| empty | Local |

Facts that shape the queue:

- Linear triage issues arrive labelled `triage` (`references/beads/linear-import.md` section 7).
- Sentry beads arrive with priority and labels `sentry,sentry-<slug>,triage` but no acceptance
  criteria. They enter through Tier 1. A regressed Sentry bead is reopened with `triage` re-added
  (`references/beads/sentry-intake.md` section 4).
- bd defaults priority to `2`. A default 2 and a chosen 2 look the same, so confirm priority on
  every queue item.
- `deferred` beads are not in the queue. A snooze (`--until`) wakes to `open` and re-enters.

## 2. Find duplicate targets

Search before every duplicate decision. `bd search` covers closed beads by default.

```bash
bd search "<keywords>" --json -n 20
bd find-duplicates --json                 # mechanical title similarity, non-closed only
bd find-duplicates --method ai --json     # slower; uses ai.model config
```

Show the candidate with its status, labels, parent and external ref next to the queue item.

## 3. Decisions

### Reject

```bash
bd update <id> --remove-label triage --add-label wontfix --actor "<me>" --json
bd close <id> -r "Won't fix: <reason>" --actor "<me>" --json
```

Sentry-backed, with a separate yes and the Sentry MCP server: `update_issue` with `status: "ignored"`,
`ignoreMode: "untilEscalating"` (`references/beads/sentry-intake.md` section 6).
Linear-backed: local only. Tell the user the Linear issue is still open there.

### Duplicate

Move what the kept bead lacks first: labels, `cycle:<start>`, acceptance criteria, parent.

```bash
bd update <keep> --add-label <label> --acceptance "<merged AC>" --actor "<me>" --json   # only missing parts
bd update <dup> --remove-label triage --actor "<me>" --json
bd duplicate <dup> --of <keep> --actor "<me>" --json
bd comment <dup> "Duplicate of <keep>: <evidence>" --actor "<me>"
```

`bd duplicate` closes the bead and adds a `duplicates` dependency. It sets no close reason and
keeps the labels, hence the comment and the label removal. Keep rule when both are external-backed:
`references/beads/linear-import.md` section 6.

### Snooze

```bash
bd defer <id> --until +1w --reason "Triage snooze: <why>" --actor "<me>" --json
```

`--until` takes `+1d`, `+1w`, `tomorrow`, `next monday`. The bead auto-wakes to `open`. The reason
is appended to notes. Leave `triage` on it so it re-enters Tier 1.

### Backlog (accepted, not now)

After the spec is written (section 4):

```bash
bd defer <id> --reason "Backlog: <why>" --actor "<me>" --json
```

No `--until`: indefinite icebox. `beads-cycle` fill and promotion consider deferred beads last.

### Ready (accepted, pull-able)

After the spec is written: leave it `open`. Do not add `cycle:<start>`; cycle fill and promotion
in `references/beads/cycle-planning.md` sections 4 and 6 own that.

## 4. Write the approved spec

One approval covers the packet for that bead. `-d` **replaces** the description: read the current
body, merge, then write. For a long body use a scratchpad file.

```bash
bd show <id> --json --include-comments
cat > "<scratchpad>/<id>-desc.md" <<'EOF'
<existing body, kept>

## Background
<approved background>

## Steps to Reproduce          (bugs only)
1. ...
EOF
bd update <id> \
  --title "<states the change>" \
  -t <bug|feature|task|chore|spike> \
  -p <0-4> \
  --body-file "<scratchpad>/<id>-desc.md" \
  --acceptance "- [ ] <criterion 1>
- [ ] <criterion 2>" \
  --add-label <area-or-kind> --remove-label triage \
  --parent <epic-id> \
  --append-notes "Execution notes: deps <none|ids>; verify <focus>; approval-sensitive <none|list>" \
  --actor "<me>" --json
bd comment <id> "Triaged: spec approved by <user>, drafted from <files>" --actor "<me>"
```

The JSON this `bd update` returns shows `"parent": null` even when the re-parent worked (verified).
Confirm with `bd show <id> --json | jq '.[0].parent'`. Never retry on the update output alone.

Optional: `--design "<approach>"`, `-e <minutes>` (estimate rules in
`references/beads/cycle-planning.md` section 8). Dependencies: `bd dep add <id> <blocker>`.

No suitable epic: follow `references/beads/epics.md` section 3 (show the plan, approval). Never create
an epic without the dedup check there.

A Linear-backed bead edited locally after the last sync keeps the local edit on the next pull
(newest wins). It is not written to Linear, and must not be.

## 5. Flag instead of spec

Only when a product or UX decision blocks the draft, or the user rejected it:

```bash
bd update <id> --add-label needs-spec --remove-label triage --actor "<me>" --json
bd defer <id> --reason "needs-spec: <the exact question>" --actor "<me>" --json
```

## 6. Decompose

Follow `references/beads/cycle-planning.md` section 8 "Decompose" with `superpowers:brainstorming`,
or plan the split with the user.
Pass `--no-inherit-labels` on every child, or children copy `triage` from the parent.

## 7. After a later Linear pull (UNVERIFIED risk)

A Linear issue edited in Linear after a local reject or duplicate may come back `open` on the next
`bd linear sync --pull` (newest wins). Check after each pull:

```bash
bd list -s open -l wontfix --json -n 0
bd list -s open --json -n 0 | jq '[.[] | select(any(.dependencies[]?; .type == "duplicates"))]'
# list rows name the edge field `type`; bd show names it `dependency_type`
```

Show any hit to the user. Re-close on a yes. Never fix it by writing to Linear.
