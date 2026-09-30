# Cycle Planning

Detail for `linear-cycle` Step 0.5. Verified against `linear-cli` as of 2026-09-30.

A cycle the team never planned is a cycle the rest of this loop cannot measure against. Velocity,
burndown and carry-over all read from the active cycle, so before touching the queue, make sure one
exists and has work in it.

**0.5a. Is there an active cycle?**

```bash
linear-cli cycles current --team <TEAM_KEY> --output json --compact --no-pager
```

`"activeCycle": null` means the team has no cycle running — either cycles are disabled for the team,
or the last one completed and nothing replaced it. Confirm which before creating anything:

```bash
linear-cli cycles list --team <TEAM_KEY> --output json --compact --fields number,name,startsAt,endsAt --no-pager
```

An empty result (`{}`) means the team has never run a cycle. Do not silently switch a team over to
cycle-based planning — **ask the user first**, then create one:

```bash
linear-cli cycles create --team <TEAM_KEY> --name "<name>" \
  --starts-at <YYYY-MM-DD> --ends-at <YYYY-MM-DD> --quiet --no-pager
```

Default to the cadence the team's existing cycles used; with no history, propose two weeks starting
today and let the user correct it.

**0.5b. Derive capacity, don't guess it.**

```bash
linear-cli sprint velocity --team <TEAM_KEY> --count 4 --no-pager
linear-cli metrics cycle --team <TEAM_KEY> --no-pager
```

Capacity for this cycle = the mean of the last up-to-4 completed cycles, in whatever unit the team
actually tracks (estimate points if issues carry estimates, otherwise issue count). With fewer than
two completed cycles there is no trend to average — say so, propose a number, and let the user set
it. Never invent a velocity figure.

**0.5c. Is the cycle underfilled?**

```bash
# What is already planned for the cycle
linear-cli sprint plan --team <TEAM_KEY> --output json --compact --fields identifier,title,estimate,state.name --no-pager
```

Underfilled = planned work is below ~70% of capacity with more than a third of the cycle remaining.
A cycle that is already at or over capacity is **not** a reason to pull more in — report the overage
and move on.

**0.5d. Fill the cycle (approval-bounded).**

Candidates come from Todo first, then Backlog, ranked by the Step 6 selection order. Only issues that
pass the actionability test in Step 6 are eligible — an unspec'd or blocked issue in a cycle is
carry-over waiting to happen.

Present the proposed cycle as a table (identifier, title, priority, estimate, why it earns a slot)
and **get explicit approval before assigning anything.** Then, per approved issue:

```bash
# There is no --cycle flag on `issues update`; cycle assignment goes through the GraphQL API.
linear-cli api mutate 'mutation($id:String!,$cycleId:String!){issueUpdate(id:$id,input:{cycleId:$cycleId}){success}}' \
  -v id=<ISSUE_UUID> -v cycleId=<CYCLE_UUID> --quiet
```

Get `<CYCLE_UUID>` from `cycles current`/`cycles list` (the `id` field) and `<ISSUE_UUID>` from
`issues list --fields id,identifier`. The identifier (`FM-123`) is not the UUID the mutation wants.

Record the plan:

```
think({
  thought: "Cycle plan: <cycle name>, capacity <N> (mean of last <k> cycles), planned <M>. Filled with <list>. Left out: <list + reason>.",
  type: "decision",
  thoughtNumber: 2,
  totalThoughts: 6,
  nextThoughtNeeded: true
})
```

**Skip this whole step** when the team does not use cycles and the user has declined to start — the
rest of the loop still works, but say once that velocity and carry-over will be unavailable.
