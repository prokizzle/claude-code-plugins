# Graph Plans

Detail for `beads-plan` Steps 3, 4 and 6. Behaviour verified against bd v1.3.0 in a scratch repo,
except where marked UNVERIFIED.

## 1. What `bd create --graph` does

- Creates a whole issue graph from one JSON file in **one transaction and one Dolt commit**. Any
  error rolls back everything.
- Node field names match `bd show --json` (`description`, `design`, `acceptance_criteria`,
  `notes`, `labels`, `priority`, `estimated_minutes`, `external_ref`, `spec_id`, `metadata`,
  `assignee`, `status`, `pinned`).
- Returns `{"ids": {"<key>": "<bead-id>", ...}}`.
- `--dry-run --json` returns `node_count`, `edge_count`, `parent_deps` and validates structure
  only. Live create can still reject a parent-child blocking path that involves stored beads.
- Rejects a blocking cycle with `graph contains a blocking dependency cycle involving node "<key>"`,
  in dry-run and live.
- Graph children do **not** inherit parent labels (unlike `bd create --parent`). Set labels on
  every node explicitly.
- Graph ids are flat (`bp-usp`), not hierarchical (`<epic>.1`).
- **No dedup.** Running the same file twice creates every bead twice. The plan never overwrites an
  existing bead.
- Comments cannot be created from a plan. Use `bd comment` after.

## 2. Prefetch (Step 3)

Run once. Keep the output in the scratchpad; the diff reads it, not new bd calls.

```bash
slug="plan:<slug>"
bd list --all --has-metadata-key plan_ref --json -n 0 \
  | jq --arg s "$slug" '[.[] | select(.metadata.plan_ref == $s or (.metadata.plan_ref | startswith($s + "/")))
      | {id, status, title, parent, plan_ref: .metadata.plan_ref, external_ref, labels,
         priority, estimated_minutes, acceptance_criteria, description}]' \
  > "<scratchpad>/existing.json"
```

- `--all` is required. Without it closed beads are missed and recreated (verified).
- `bd list --parent <id>` returns direct children only. With sub-epics, list each sub-epic too.
- Title fallback, only for tasks with no `plan_ref` match: list the epic and each sub-epic with
  `bd list --all --parent <id> --json -n 0`. Compare titles lowercased, with any leading `[...]` prefix
  (legacy `[Feature]` titles, caller prefixes) and surrounding whitespace removed.
- Also run `bd find-duplicates --json` after creation, not before. It catches near-duplicates the
  title rule missed (for example a Linear-imported bead with a different title).

Epic lookup: `plan_ref == "plan:<slug>"`. Missing, but the caller named an existing epic: use that
id as `parent_id`. Caller named none and a same-titled epic exists: show it and ask before reusing.

## 3. Build the file (Step 6)

Write the file with your file-editing tool, not shell heredocs: bodies contain quotes and newlines.
Real newlines in JSON strings must be `\n`.

```json
{
  "commit_message": "beads-plan: <slug> (<n> beads)",
  "nodes": [
    { "key": "epic", "title": "<Feature name>", "type": "epic",
      "labels": ["<area>"], "priority": 2,
      "description": "## Goal\n...\n\n## Architecture\n...",
      "spec_id": "docs/superpowers/plans/<date>-<feature>.md",
      "metadata": { "plan_ref": "plan:<slug>" } },

    { "key": "t01", "title": "Add auth", "type": "feature", "parent_key": "epic",
      "labels": ["auth"], "priority": 2, "estimated_minutes": 180,
      "description": "## Background\n...",
      "acceptance_criteria": "- [ ] ...\n- [ ] Verified: `<command>` passes",
      "design": "Files: ...\nApproach: ...",
      "spec_id": "docs/superpowers/plans/<date>-<feature>.md",
      "metadata": { "plan_ref": "plan:<slug>/t01" } },

    { "key": "t02", "title": "Add sessions", "type": "feature", "parent_key": "epic",
      "labels": ["auth"], "estimated_minutes": 120,
      "acceptance_criteria": "- [ ] ...",
      "metadata": { "plan_ref": "plan:<slug>/t02" } }
  ],
  "edges": [
    { "from_key": "t02", "to_key": "t01", "type": "blocks" }
  ]
}
```

| Field | Rule |
|---|---|
| `key` | Plan-local, lowercase, unique. Same as the `plan_ref` suffix. |
| `parent_key` / `parent_id` | New parent in this file / existing bead id. Do not repeat it in `edges`. |
| `edges[].type` | Defaults to `blocks`. **`from` is blocked by `to`** (verified). |
| `from_id` / `to_id` | An existing bead id in place of a key (verified both directions). |
| `estimate` | Alias for `estimated_minutes`; prefer the canonical name. |
| `status` | Omit. New beads are `open`. |
| `assignee` | Omit unless the caller asked. |
| Timestamps | RFC3339 only. `+6h` is rejected in plans. |

Check before create:

```bash
jq empty "<scratchpad>/graph.json"
jq '[.nodes[].key] | group_by(.) | map(select(length>1))' "<scratchpad>/graph.json"   # must be []
jq '[.nodes[] | select(.type != "epic" and ((.acceptance_criteria // "") == ""))] | map(.key)' "<scratchpad>/graph.json"  # must be []
bd create --graph "<scratchpad>/graph.json" --dry-run --json | jq '{node_count, edge_count, parent_deps}'
```

Then create and keep the map:

```bash
bd create --graph "<scratchpad>/graph.json" --json --actor "<me>" | tee "<scratchpad>/ids.json"
```

## 4. Phases and gates

A phase rule like "Tier 1 blocks Tier 2" is N x M edges between beads. Use sub-epics instead:

1. One sub-epic per phase: `type: epic`, `parent_key: "epic"`, labels include the phase label,
   `plan_ref` `plan:<slug>/tier-<n>`.
2. Phase beads use the sub-epic as `parent_key`.
3. One edge per phase pair: `{ "from_key": "tier-2", "to_key": "tier-1", "type": "blocks" }`.

Verified: a child of a blocked sub-epic is blocked too, so Tier 2 beads stay out of `bd ready`
until the Tier 1 sub-epic closes. The Tier 1 sub-epic closes through
`bd epic close-eligible` (approval, `references/beads/epics.md` section 4) once all its children are closed.
Tell the user that phase N+1 opens only after that close.

Never put `blocks` edges on the top project epic: every child would be blocked.

A cross-cutting blocker ("Foundation blocks everything", "Auth blocks every authenticated
feature"):

- Foundation: put it in the first phase. The phase gate does the rest.
- Auth-style blockers inside a phase: one bead-level edge per dependent bead.

## 5. Updates on rerun (Step 4 drift)

One `bd update` per bead, each approved:

```bash
bd update <id> --acceptance "<new AC>" --json --actor "<me>"
bd update <id> -e <minutes> --json --actor "<me>"
bd update <id> --design "<notes>" --json --actor "<me>"
bd update <id> --add-label <label> --json --actor "<me>"
bd update <id> --set-metadata plan_ref=plan:<slug>/<key> --json --actor "<me>"   # stamp a title match
bd update <id> --parent <epic> --json --actor "<me>"                              # no label copy
```

- `-d` **replaces** the description. Merge the current body first (`references/beads/cycle-planning.md` section 7).
- `--metadata '<json>'` merges keys into existing metadata; it kept `pr` (verified). Prefer
  `--set-metadata key=value`: one key, no JSON quoting.
- Never change `external_ref` on a bead whose ref contains `linear.app/` or starts with `sentry-`.
- Missing edge between two existing beads: `bd dep add <blocked> <blocker> --json`. Re-adding an
  existing edge is a no-op (verified).

## 6. Verify (Step 7)

```bash
bd list --all --has-metadata-key plan_ref --json -n 0 \
  | jq --arg s "plan:<slug>/" '[.[] | select(.metadata.plan_ref | startswith($s))] | length'
bd lint <non-epic ids...> --json # reads acceptance_criteria (verified); epics fail on Success Criteria
bd dep cycles --json            # []
bd blocked --json               # phase gates show here
bd ready --exclude-type epic,milestone --json
```

The `plan_ref` count must equal the number of plan tasks (plus sub-epics) that are not closed
orphans. A mismatch means a partial earlier run or a duplicate; show it before syncing.
