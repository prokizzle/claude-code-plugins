# Organize by Epic

Detail for `beads-cycle` Step 0.2 and Step 4. Epics group work by project. Cycles use labels
(`cycle-planning.md`), so a bead never needs two parents.

## How bd treats epics

- A bead has one parent (`--parent` on create, `bd update <id> --parent <epic>` later,
  `--parent ''` removes it).
- `parent-child` does not block a child while the parent is open. A child of a **blocked** parent
  is blocked too. Never put `blocks` edges on a project epic.
- Epics appear in `bd ready`. Always pass `--exclude-type epic,milestone` when pulling work.
- `bd create --parent` copies the parent's labels to the child. Pass `--no-inherit-labels` and add
  labels explicitly. `bd update --parent` does not copy labels.
- `bd close` refuses an epic with open children. That is correct; do not `--force` it.
- `bd update --parent` keeps the bead id. Only `bd create --parent` gives a hierarchical id
  (`<epic>.1`).

## 1. Inventory

```bash
bd list -t epic --all --json -n 0
bd list --no-parent --exclude-type epic,milestone --json -n 0   # root work beads
bd epic status --json                    # epics with children only
```

## 2. Linear project to epic

bd does not map Linear projects. Build the map from `linear-cli`. Without it, ask the user which
project each root bead belongs to, or treat the beads as orphans (section 3).

```bash
linear-cli projects list --output json --compact --no-pager --all       # id, name, url, state, dates
linear-cli issues list --team <KEY> --project "<name>" --output json --compact --no-pager --fields identifier --all
```

`--all` is required: list commands stop at 50 rows by default. `issues list --fields project`
returns only `project.name`, never the id, so take ids from `projects list` and loop per project
name. Two projects with the same name: stop and ask. Then per project:

1. Look for an existing project epic first (no duplicates). `--all` is required, or a closed epic
   is missed: `bd list --all -t epic --external-ref linear-project:<project-id> --json`
   - 0: create it (step 2).
   - 1, closed: `bd reopen <id> -r "project active again"` (approval). Do not create a new one.
   - More than 1: stop and propose a merge. Move the children with `bd update <child> --parent <keep>`,
     then `bd duplicate <extra> --of <keep>`, on approval.
2. Missing: `bd create "<Project name>" -t epic -l linear-project --external-ref linear-project:<project-id> --actor "<me>" --json`.
   bd does not enforce unique refs, so run the step 1 check right before every create.
3. For each Linear issue in the project, find its bead by canonical URL
   (`bd list --all --external-ref https://linear.app/<ws>/issue/<ID> --json`). If that bead has no
   parent, `bd update <bead> --parent <epic>`. A bead that already has a Linear parent keeps it;
   its root inherits the project epic.

`linear-project:` refs do not contain `linear.app/` and `/issue/`, so `bd linear sync` ignores
them. Whether a later Linear pull resets a parent set this way is UNVERIFIED (a forced
`--prefer-linear` pull kept it, but Linear had no change to apply): after the next re-sync,
spot-check `bd show <bead> --json | jq '.[0].parent'`. A bead that gains a Linear parent while it
sits under a project epic is untested: report any such bead to the user.

Alternative: `bd linear sync --pull --milestones` makes project **milestones** into epics with
refs `linear:project-milestone:<id>`. Use it when the team plans by milestone. Pick one model per
repo and record the decision (`conventions.md`).

## 3. Orphans

Root beads with no Linear project (local beads, Linear issues without a project):

1. Group by label or area (`bd label list-all --json`, `bd list --no-parent -l <label> --json`).
2. Propose one epic per coherent group. Leave a single `Unplanned` epic for the rest.
3. Show the plan as a table (epic, beads, reason), get approval, then create and re-parent.

Sentry beads go under one epic per Sentry project, titled `Sentry: <project-slug>`, labelled
`sentry`, keyed by `--external-ref sentry-project:<project-slug>` (see `sentry-intake.md`).

## 4. Epic hygiene each cycle

```bash
bd epic status --json
bd epic close-eligible --dry-run --json
```

Show the eligible list, then on approval `bd epic close-eligible --json`. Post a cycle summary on
each active epic with `bd comment <epic> "<done this cycle; remaining; next>"`. This replaces
Linear project updates.

## 5. Tie-break in Step 6

An epic is active if any child is `in_progress` or closed this cycle. Among beads at the same
priority, children of active epics go first.
