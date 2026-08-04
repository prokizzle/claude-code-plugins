# linear-cli Reference

> **Install**: `cargo install linear-cli` — NOT npm/npx. Binary: `~/.local/bin/linear-cli`.
> **Auth**: `printf '%s\n' "$LINEAR_API_KEY" | linear-cli config set-key`

## Agent-Mode Flags (use on every command)

```
--output json          # machine-readable (use this, not table)
--compact              # no pretty-print, fewer tokens
--fields a,b.c         # limit fields returned (dot-paths ok)
--no-pager             # never block on interactive pager
--quiet                # suppress decorative headers/tips
--no-color             # clean output for logs/CI
--filter field=value   # server-side filter (= != ~= operators; dot-paths; AND when multiple)
--limit N              # cap results
--all                  # fetch all pages
--id-only              # return only ID of created/updated resource (for chaining)
--yes                  # auto-confirm destructive prompts
--dry-run              # preview mutations without applying
```

**Minimal agent invocation pattern:**
```bash
linear-cli issues list --output json --compact --no-pager \
  --fields identifier,title,state.name,state.type,assignee.name \
  --state "In Progress" --team ENG
```

---

## Linear Lifecycle: Canonical State Types

Linear has **7 fixed state type categories**. Team-defined status names vary; the types are invariant.

| Type | Role | Example statuses |
|------|------|-----------------|
| `triage` | Intake inbox — not yet backlog | Triage |
| `backlog` | Acknowledged, not planned | Icebox, Backlog |
| `unstarted` | Planned/ready, not yet started | Todo |
| `started` | Active work | In Progress, In Review, Ready to Merge |
| `completed` | Done | Done |
| `canceled` | Won't do | Canceled, Won't Fix, Could not reproduce |
| `duplicate` | Reserved system status | Duplicate (cannot be renamed) |

**Critical**: never hardcode status names. Filter by `state.type` not `state.name` for cross-team portability.

```bash
# List statuses for a team to discover actual names
linear-cli statuses list --team ENG --output json --no-pager

# Filter issues by type (portable across all teams)
linear-cli issues list --team ENG --state "In Progress" --output json --compact --no-pager
```

---

## Subcommand Reference

### `issues` — Core Issue Operations

```
issues list       # list issues (supports rich filtering)
issues get <ID>   # full issue details
issues create     # create issue
issues update <ID># update fields
issues start <ID> # set In Progress + assign to me
issues stop <ID>  # return to backlog
issues close <ID> # ⚠ mark Done (see GOTCHA below)
issues comment <ID> --body "msg"  # add comment
issues assign <ID> --assignee me  # assign
issues move <ID> --project P      # move to project
issues transfer <ID> --team ENG2  # move to different team
issues archive <ID>               # archive
issues link <ID>                  # print URL
```

**`issues list` key flags:**
```
-t, --team ENG          # required when no default team
-s, --state "In Progress"  # filter by state name (brittle — prefer --filter)
-a, --assignee me|email|name
    --mine              # shortcut for --assignee me
    --project "Name"    # filter by project
-l, --label "Bug"       # filter by label
    --since -7d|today|2024-01-15
    --group-by state|priority|assignee
    --count-only        # just the count
    --archived          # include archived
```

**`issues create` key flags:**
```
-t, --team ENG          # required
-d, --description "md"  # markdown body; use "-" to read stdin
-p, --priority 0|1|2|3|4  # 0=none 1=urgent 2=high 3=normal 4=low
-s, --state "Todo"      # initial state (defaults to first backlog state)
-a, --assignee me|email
-l, --labels "Bug" -l "Backend"  # repeatable
    --due today|+3d|+1w|YYYY-MM-DD
-e, --estimate N        # story points
    --template "Name"   # use template defaults
    --data -            # JSON input via stdin (overrides individual flags)
```

**`issues update <ID>` key flags** — same as create plus:
```
-T, --title "New title"
    --project "Name"    # move to project
```

**⚠ `issues close` GOTCHA**: maps to **alphabetically first** `completed`-type state — not necessarily the team's "Done". For example, on a team with "Done" and "Published" (both completed-type), this may land on "Published". Prefer explicit `--state "Done"` or use `issues update <ID> --state Done`:
```bash
# Safe: explicit state name
linear-cli issues update ENG-123 --state Done --quiet --no-pager

# Or use the shortcut that resolves correctly per branch context:
linear-cli done   # marks current branch's issue Done (same gotcha applies)
```

---

### `triage` — Inbox Management

```
triage list [-t TEAM]       # list unassigned/unreviewed issues
triage claim <ID>           # assign to self, move to backlog
triage snooze <ID> [-d 1d|1w]  # snooze (default 1d)
```

Triage is a **pre-backlog inbox**. Issues here are NOT yet in the workflow. Actions:
- `claim` → assigns to self + moves to backlog (accepts into workflow)
- `snooze` → defers without rejecting
- `issues update <ID> --state Canceled` → decline/reject

---

### `sprint` — Cycle Sprint View

```
sprint status [-t TEAM]         # current sprint status/progress
sprint progress [-t TEAM]       # completion percentage
sprint plan [-t TEAM]           # issues planned for next cycle
sprint burndown [-t TEAM]       # ASCII burndown chart
sprint velocity [-t TEAM]       # velocity across recent cycles
sprint carry-over [-t TEAM] [--force]  # move incomplete → next cycle
```

Alias: `sp`

---

### `cycles` — Raw Cycle Management

```
cycles list -t TEAM          # all cycles for team
cycles current -t TEAM       # active cycle details
cycles get <CYCLE_ID>        # specific cycle
cycles create -t TEAM --name "Sprint 5" --start-date ... --end-date ...
cycles update <ID> --name ...
cycles complete <ID>
```

Alias: `c`

---

### `metrics` — Velocity & Burndown Data

```
metrics cycle <CYCLE_ID>        # cycle metrics (velocity, burndown)
metrics project <PROJECT_ID>    # project progress
metrics velocity <TEAM> --cycles N  # team velocity over N cycles
```

Alias: `mt`

---

### `labels` — Label Management

```
labels list [--type issue|project]
labels create "Name" --color "#10B981" [-t TEAM]
labels update <ID> --name "New" --color "#..."
labels delete <ID> --force
```

**Apply labels to issue:**
```bash
linear-cli issues update ENG-123 --labels "Bug" --labels "Backend" --quiet --no-pager
```

Workspace labels (no `--team`) apply everywhere; team labels are scoped.

---

### `statuses` — Workflow State Discovery

```
statuses list -t TEAM          # list all states with type + position
statuses get "In Progress" -t TEAM  # state details
```

**Always run `statuses list` before hardcoding state names.** Use `--output json --compact` to parse state IDs for scripted updates:
```bash
# Get first started-type state ID for a team
linear-cli statuses list --team ENG --output json --compact --no-pager \
  | jq '[.[] | select(.type == "started")] | sort_by(.position) | first | .id'
```

---

### `context` — Agent Branch Detection

```
linear-cli context --output json --id-only --no-pager
```

Detects the current Linear issue from the git branch name (e.g., branch `eng-123-my-feature` → returns `ENG-123`). **Key command for agentic workflows** — call this at session start to know which issue is in scope.

---

### `done` — Mark Current Issue Done

```
linear-cli done
```

Uses branch → issue resolution (same as `context`), then marks it complete. Same **alphabetically-first completed-state gotcha** as `issues close`. Safe for single-Done-state teams; otherwise prefer explicit `issues update <ID> --state Done`.

---

### `git` — Branch + PR Operations

```
git checkout <ID>        # checkout (or create) branch for issue
git branch <ID>          # print branch name without checking out
git create <ID>          # create branch without checkout
git commits              # show commits with Linear issue trailers (jj only)
git pr <ID> [--draft]    # create GitHub PR from Linear issue
```

---

### `relations` — Issue Dependencies

```
relations add <ID> --type blocks|blocked-by|related --target <ID2>
relations remove <ID> --relation-id <REL_ID>
relations parent <ID> --parent <PARENT_ID>
relations unparent <ID>
relations list <ID>
```

---

### `bulk` — Mass Updates

```
bulk update-state --ids "ENG-1,ENG-2" --state "In Progress"
bulk assign --ids "ENG-1,ENG-2" --assignee me
bulk label --ids "ENG-1,ENG-2" --label "Bug"
bulk unassign --ids "ENG-1,ENG-2"
```

---

### `search` — Full-Text Search

```
search issues "query string" [-t TEAM] [--output json]
search projects "query string"
```

---

### `projects` — Project Management

```
projects list
projects get <ID>
projects create "Name" [-t TEAM]
projects update <ID> [--name ...] [--description ...]
projects archive <ID>
projects members <ID>
projects add-labels <ID> --labels "L1"
```

---

### `teams` / `users` / `whoami`

```
teams list --output json --no-pager     # discover team keys (e.g., ENG)
teams get ENG
teams members ENG
users list --output json --no-pager
whoami --output json --no-pager         # current auth identity
```

**Always run `teams list` first** when team key is unknown.

---

### `notifications` — Inbox

```
notifications list [--unread]
```

---

### `history` — Audit Trail

```
history <ID>    # issue change history
```

---

### `export` — Bulk Data

```
export --team ENG --format csv|json|markdown --output ./out.csv
export --state Done --since -30d
```

---

### `api` — Raw GraphQL

```
linear-cli api --query '{ viewer { id name email } }' --output json --no-pager

# Mutation via stdin:
echo '{"query":"mutation { issueUpdate(id:\"ENG-123\",input:{stateId:\"STATE-UUID\"}){success}}"}' \
  | linear-cli api --stdin --output json --no-pager
```

Use `api` when no subcommand covers the needed GraphQL operation.

---

## Filter Syntax

```
--filter field=value          # exact match (case-insensitive)
--filter field!=value         # not equal
--filter field~=value         # contains (case-insensitive)
--filter a.b.c=value          # dot-path for nested fields
                              # multiple --filter flags = AND logic
```

**Common filter patterns:**
```bash
# My in-progress issues on a team
--state "In Progress" --filter assignee.name~=Nick --team ENG

# High+ priority unstarted
--state Todo --filter priority=1   # 1=urgent
--state Todo --filter priority=2   # 2=high

# Issues in a specific project
--filter project.name~=Onboarding

# Specific label
--filter labels.name=Bug

# Filter by state name (brittle — prefer type)
--filter state.name="In Review"
```

---

## Common Agentic Workflows

### 1. Session Orientation
```bash
# What issue am I on?
linear-cli context --output json --compact --no-pager

# What states does this team have?
linear-cli statuses list --team ENG --output json --compact --no-pager \
  | jq '.[] | {name, type, position}' 

# What's in triage?
linear-cli triage list --team ENG --output json --compact --no-pager
```

### 2. Start Work on Issue
```bash
# Move to started (use actual state name from statuses list)
linear-cli issues update ENG-123 --state "In Progress" --quiet --no-pager
# OR use the shortcut (sets In Progress + assigns to me):
linear-cli issues start ENG-123 --quiet --no-pager
```

### 3. Create Issue from Finding
```bash
linear-cli issues create "Fix null pointer in AuthService" \
  --team ENG \
  --priority 2 \
  --labels "Bug" \
  --description "Stack trace: ..." \
  --output json --compact --no-pager
```

### 4. Triage an Incoming Issue
```bash
# View triage queue
linear-cli triage list --team ENG --output json --compact --no-pager

# Claim it (self-assign + move to backlog)
linear-cli triage claim ENG-456 --quiet --no-pager

# Or decline
linear-cli issues update ENG-456 --state Canceled --quiet --no-pager

# Snooze for a week
linear-cli triage snooze ENG-456 --duration 1w --quiet --no-pager
```

### 5. Complete Work
```bash
# Safe completion — explicit state name
linear-cli issues update ENG-123 --state Done --quiet --no-pager

# Or from current branch context:
linear-cli done --quiet --no-pager
```

### 6. Sprint Health Check
```bash
linear-cli sprint status --team ENG --output json --compact --no-pager
linear-cli sprint burndown --team ENG --no-pager
linear-cli sprint velocity --team ENG --no-pager
```

### 7. Add Comment / Reply
```bash
linear-cli issues comment ENG-123 --body "Fixed in abc1234. Root cause: ..." \
  --quiet --no-pager
```

### 8. Move Issue Between Teams
```bash
linear-cli issues transfer ENG-123 --team PLATFORM --quiet --no-pager
```

### 9. Bulk State Update
```bash
linear-cli bulk update-state --ids "ENG-1,ENG-2,ENG-3" \
  --state Done --yes --quiet --no-pager
```

### 10. Discover Teams + Default Config
```bash
linear-cli teams list --output json --compact --no-pager \
  | jq '.[] | {key, name, id}'
linear-cli whoami --output json --compact --no-pager
```

---

### `--filter state.type=` does not work

`--filter` matches against the returned JSON, and an issue's `state` object contains only
`{"name": ...}` — there is no `type` key. `--filter state.type=<anything>` therefore matches
nothing, exits 0, and prints `[]` with no warning.

Verified against linear-cli 0.3.27 on a live team: `--state backlog` returned 15 issues,
`--filter state.name=Backlog` returned 15, `--filter state.type=backlog` returned 0.

Use `--state <name>` (matched case-insensitively) or `--filter state.name=<Name>`. For teams that
renamed their states, resolve the real name first:

```bash
linear-cli statuses list --team <KEY> --output json --compact --no-pager
```

## Anti-Patterns (Never Do These)

| Anti-pattern | Why bad | Correct pattern |
|---|---|---|
| `--state "In Progress"` hardcoded | Breaks on teams that renamed the state | Query `statuses list --team <KEY>` first, then pass the real name. **Not** `--filter state.type=` — see below |
| `issues close <ID>` blindly | Maps to alphabetically-first completed state | `issues update <ID> --state Done` |
| Polling `issues list` for changes | Hits rate limits, stale data | Use webhooks or Linear MCP tools |
| Moving issue triage → started directly | Bypasses backlog/intake workflow | triage → backlog → unstarted → started |
| Canceling/marking duplicate autonomously | Destructive, irreversible, needs human | Propose + await confirmation |
| Fetching all issues without filters | Rate limits, token waste | Always `--filter` + `--limit` + `--fields` |
| Assuming `issueUpdate` succeeded | GraphQL returns 200 even on partial failure | Verify resulting state after mutation |
| Status thrashing (back-and-forth) | Distorts analytics, confuses team | Make fewer, higher-confidence transitions |
| Running without `--no-pager` in scripts | Hangs waiting for TTY | Always `--no-pager` in automation |

---

## GraphQL State Query (when using `api` directly)

When you need to resolve "first started state" for a team without hardcoding:
```graphql
query StartedState($teamId: String!) {
  workflowStates(
    filter: { team: { id: { eq: $teamId } }, type: { eq: "started" } }
    first: 1
    orderBy: createdAt
  ) {
    nodes { id name type position }
  }
}
```

Use `linear-cli api` to run this, or use the `statuses list` command and parse with jq.

---

## Config & Auth

```bash
linear-cli auth status          # check token validity
linear-cli doctor               # connectivity + config check
linear-cli setup                # guided onboarding wizard
linear-cli config set-key       # set API key from stdin

# Per-invocation profile override
linear-cli issues list --profile work

# Env vars
LINEAR_API_KEY=...              # API key
LINEAR_CLI_OUTPUT=json          # default output format
LINEAR_CLI_NO_PAGER=1           # disable pager globally
LINEAR_CLI_YES=1                # auto-confirm globally
```

---

## Pagination

```bash
# First page
linear-cli issues list --team ENG --limit 50 --output json --no-pager

# Subsequent pages (use cursor from previous response's .pageInfo.endCursor)
linear-cli issues list --team ENG --limit 50 --after CURSOR --output json --no-pager

# Fetch everything (use carefully — may be slow/large)
linear-cli issues list --team ENG --all --output json --no-pager
```
