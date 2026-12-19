# Beads Setup

Detail for `beads-cycle` Step 0. Verified against bd v1.3.0 in scratch repos. Items marked
UNVERIFIED were not tested: check `--help` before relying on them.

No `bd` command: stop and ask the user to install beads v1.3.0 or later. Do not track the work in
another tool without asking.

**Bootstrap order**, from any skill. Every write needs the approval its section names.

1. Telemetry question, once per machine (section 3, Telemetry).
2. Detect (section 1). Not initialized: section 6 if the remote has beads history, else sections 2 and 3.
3. Repair local wiring (section 4).
4. Dolt remote and first push (section 5).
5. `bd sync --json --no-adopt`, to pull before any planning or write. Exit 2 or 4: stop and tell the
   user (`pr-and-close.md` section 6).

## 1. Detect

```bash
bd version
bd where --json
```

| Result | Meaning |
|---|---|
| exit 0, JSON has `prefix` and `database_path` | Initialized. Skip to section 4. |
| exit 0, JSON has only `path` and `schema_version` | Fresh clone: `.beads/` is committed but `.beads/embeddeddolt/` is missing. `bd list` and `bd info` fail with `no beads database found`. Go to section 6. |
| exit 1, `"error":"no_beads_directory"` | No `.beads/` here. Run `git ls-remote origin refs/dolt/data`. A ref: the init commit was never git-pushed; go to section 6. No ref: go to section 2. |

Test it in one line: `bd where --json | jq -e 'has("prefix")'`. `bd info --json` also exits non-zero
on a fresh clone; once initialized its keys are `config`, `database_path`, `issue_count`, `mode`
and `schema_version` (verified; no prefix key). Read the prefix from `bd where --json` `.prefix`. Do not use
`bd context`: it errored both before and after init in testing.

## 2. Pre-init checks

Ask the telemetry question (section 3, Telemetry) before the first bd command on the machine.

`bd init` runs `git commit` ("bd init: initialize beads issue tracking") on its own. It commits
**every staged change** along with its files (verified: a staged file landed in the init commit). It also runs `git init` in a non-git directory.

```bash
git rev-parse --is-inside-work-tree       # must be a git repo
git diff --cached --quiet || echo STAGED  # must print nothing
git remote get-url origin                 # note it; bd adopts it as the Dolt remote
git ls-remote origin refs/dolt/data       # non-empty = remote already has beads history
```

- Staged changes: stop. Ask the user to commit or unstage first.
- Remote already has `refs/dolt/data`: do **not** init. Go to section 6 (`bd bootstrap`). bd 1.3.0
  does not refuse here: it clones the remote data, prints `Bootstrapped from remote`, and adds a
  second `bd init` git commit that will likely conflict with the first machine's init commit.
- **jj co-located repo:** run `jj status` first. Start from a clean change (`jj new`). After init,
  run `jj git import` and `jj log -r '@-|@'` to confirm the init commit landed where expected.
  How jj absorbs bd's direct git commit is UNVERIFIED; inspect before pushing.

## 3. Init (approval)

Show the user what will be written, then:

```bash
bd init --non-interactive --init-if-missing -p <prefix> --skip-agents
```

`--init-if-missing` makes a re-run a no-op: it prints `Skipping init: workspace already initialized.`,
exits 0 and makes no commit. Without it a re-run exits 1 and suggests `bd init --reinit-local`.
Never follow that hint without the user.

- `<prefix>`: short, lowercase, repo-specific (default is the directory name). IDs look like
  `<prefix>-<hash>`.
- `--skip-agents` keeps bd from writing agent files: `AGENTS.md`, `CLAUDE.md` blocks, `.claude/settings.json`
  SessionStart hook, `.agents/`, `.codex/` and `.cursor/`. In Claude Code, offer `bd setup claude`
  separately if the user wants the `bd prime` SessionStart hook. Check it with
  `bd setup claude --check`. In any other agent, run `bd prime` by hand when its output is wanted.
- Add `--skip-hooks` if the user does not want git hooks. Hooks do not move Dolt data; they are
  optional, and jj repos work without them.
- Never pass `--force`, `--reinit-local`, `--discard-remote` or `--destroy-token` without the user.
  Exit codes 10, 11 and 12 are documented as init refusing to destroy data (UNVERIFIED: not
  triggered in testing). Any non-zero exit: stop and report.
- Do not use `--contributor` or `--team` here. They need a TTY.
- `--stealth` writes only `.git/info/exclude` and makes no commit. Use it only when the user wants
  beads local and untracked. It also means no shared Dolt remote config in git.

### What init writes

| Path | Tracked |
|---|---|
| `.beads/config.yaml` (holds `sync.remote`), `metadata.json`, `README.md`, `.gitignore`, `hooks/*` | Committed |
| Root `.gitignore` block: `.dolt/`, `*.db`, `.beads-credential-key`, `.beads/proxieddb/`, `*.gate.lock*` | Committed |
| `.beads/embeddeddolt/`, `push-state.json`, `last_pull`, `backup/`, `*.lock`, `.local_version` | Ignored |
| git config `core.hooksPath=<abs path>/.beads/hooks`, `beads.role=maintainer` | Local git config |

`issues.jsonl` is not the sync channel. Do not commit or hand-edit it.

`core.hooksPath` is an absolute path. An existing pre-commit hook is moved to
`.beads/hooks/pre-commit.backup` and chained.

### Telemetry

Metrics are on by default (`bd metrics` prints `Anonymous usage metrics: ON`). This is a
user-global setting, not repo config: `.beads/config.yaml` has no metrics key, and `bd metrics off`
writes `metrics.disabled: true` to `~/.config/bd/config.yaml`. The first `bd init` already sends
events, so ask once per machine **before the first bd command**, not after init. On a yes:
`bd metrics off`.

## 4. Repair local wiring (every run, no prompt)

```bash
git config --get beads.role || git config beads.role maintainer
git config --get core.hooksPath                  # expect .../.beads/hooks unless user skipped hooks
bd hooks list
```

Missing hooks on a clone where the user wants them: `bd hooks install --beads`.

## 5. Dolt remote on GitHub

### Detect

```bash
bd dolt remote list --json        # exit 0 + [] = none; exit 1 = no DB (fresh clone), not "no remote"
git ls-remote origin refs/dolt/data
```

`bd init` normally adopts git origin automatically and prints
`Configured Dolt remote: origin -> <url>`. URL forms it writes:

| git origin | Dolt remote |
|---|---|
| `https://github.com/o/r.git` | `git+https://github.com/o/r.git` |
| `git@github.com:o/r.git` | `git+ssh://git@github.com/o/r.git` |

### Add when missing

Only when `bd dolt remote list --json` exits 0 and prints `[]` (approval):

```bash
bd dolt remote add origin git+ssh://git@github.com/<owner>/<repo>.git --allow-git-origin
```

- With a GitHub git origin, the `git+ssh` form is refused without `--allow-git-origin`
  ("this URL matches the git origin"; verified). A `git+file://` local origin was not refused.
- `bd dolt remote add` silently **overwrites** an existing remote of the same name and rewrites
  `sync.remote` in the tracked `.beads/config.yaml`. An `origin` already listed with a different
  URL: show both URLs and ask. Never re-add over it.
- A remote change leaves `M .beads/config.yaml`. Commit it.
- `bd dolt push --yes` adopting a GitHub origin is UNVERIFIED. With a local-path origin and no
  remote it printed `No remote is configured — skipping.`
- `bd sync` and `bd dolt push` adopt a Dolt remote derived from git origin only with consent:
  interactively or with `-y/--yes`. `--no-adopt` (or `BD_NO_REMOTE_ADOPT=1`) disables adoption.
  With no remote, non-interactive `bd sync --json` and `bd sync --json --yes` both returned
  `status:"no-remote"`, exit 0, with a local-path origin (verified). Adopting a GitHub origin is
  UNVERIFIED. Routine syncs always pass `--no-adopt`, so no sync can make the first push; the first
  push is the explicit `bd dolt push` below, after approval. Never pass `--yes` to `bd sync`.

### First push (approval)

1. The GitHub repo must already have a branch. Push one with git first, or bd fails with
   `git remote has no branches`.
2. Tell the user the push creates `refs/dolt/data` and a branch `__dolt_remote_info__` that shows
   in `git branch -a` and very likely on GitHub. Get a yes.
3. `bd dolt push`
4. Verify: `git ls-remote origin refs/dolt/data` returns a ref.
5. Git-push the `bd init` commit too. `bd dolt push` sends only `refs/dolt/data` and
   `__dolt_remote_info__`; a clone without the init commit has no `.beads/`.

Auth goes through the user's git credentials (bd shells out to git). A real github.com push was not
tested; on an auth error, check `gh auth status` and the SSH key, then retry.

### Day to day

| Command | Use |
|---|---|
| `bd sync --json --no-adopt` | Default for Step 0 and Step 11e: pull, conflict check, push. Exit codes in `pr-and-close.md` section 6. |
| `bd dolt pull` | Pull only. Run `bd dolt commit -m "..."` first if the working set is dirty. |
| `bd dolt push` | Only when the user says they are the sole writer. A non-fast-forward error means run `bd sync`; never retry the push alone. |

`dolt.auto-commit` is on by default: each write is a Dolt commit. Leave `dolt.auto-push` off unless
the user is the only writer; concurrent git-protocol pushes can corrupt remote history.

## 6. Second clone or fresh machine

`git clone` does not fetch `refs/dolt/data`.

```bash
bd bootstrap --dry-run
bd bootstrap --yes
bd hooks install --beads              # fresh clones have no core.hooksPath
git config beads.role maintainer      # bd warns "beads.role not configured" until set
bd where --json | jq -e 'has("prefix")'
bd list --json -n 5                   # confirm issues arrived
git status --short .beads .beads.gate.lock
```

`.beads/` untracked after bootstrap: the first machine never git-pushed its init commit. Tell the
user; do not create a new init commit. A root `.beads.gate.lock` showing as untracked: add it to the
root `.gitignore`. jj repos: run `jj status` before any commit, since jj snapshots untracked files
that are not ignored (UNVERIFIED in testing).

Never run `bd init` to "fix" a clone. bd also warns if `.beads` is not mode 0700; `chmod 700 .beads`.
