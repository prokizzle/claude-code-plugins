# Skip-Gate State File (Step 0.5)

In a jj repository without a `.git` folder, run `export GIT_DIR=$(jj git root)` before these scripts and before the
`gh` calls of Step 0. Unset it once you are in a PR's worktree.

The decision table and the two hard rules are in `SKILL.md`. This file holds the state file, what a skip saves, and how to record an outcome.

## Create the state file

State lives in the common git dir, so it is per-repo, survives across sweeps, and can never be committed
or need a gitignore entry. Not `--git-dir`: inside a PR's worktree that is a folder which `leave` removes.

```bash
STATE="$(git rev-parse --path-format=absolute --git-common-dir)/babysit-state.json"
[ -f "$STATE" ] || echo '{}' > "$STATE"
```

## What a skip saves

**What each skip actually saves.** A FULL pass per PR spends roughly: one worktree plus a
rebase, two `agent-reviews` calls, a `gh pr checks`, and one subagent dispatch per failing check
(§ 4.1). SKIP spends nothing beyond the shared Step 0 call, or two `agent-reviews` calls for an armed PR
with new activity. FAST PATH spends those two calls and the Step 5 checks.

The gate is the *only* thing standing between a `/loop` and re-deriving every PR from scratch every
cycle, so a sweep over unchanged PRs should be nearly free. If a sweep over an idle repo is costing
real tokens, the gate is not matching — check the fingerprint before blaming the interval.

## Record the outcome

**Record the outcome** at the end of each PR's processing, whichever path ran:

```bash
# outcome ∈ merge-ready | refactored | updated | blocked | skipped
# unresolved-count: -1 if this pass did not reach Step 2 (a STOP in Step 1, for example). Never 0 for "not read".
# Set STATE here too: a variable from an earlier Bash call is gone by now.
STATE="$(git rev-parse --path-format=absolute --git-common-dir)/babysit-state.json"
python3 - "$STATE" "<number>" "<sig>" "<outcome>" "<unresolved-count>" <<'PY'
import json, os, sys, tempfile

path, num, sig, outcome, unresolved = sys.argv[1:6]

# Tolerate a missing or corrupt state file. This runs unattended on a loop; a bad read must
# degrade to "no cached state" (every PR takes the FULL path once) rather than crash the sweep.
try:
    with open(path) as f:
        d = json.load(f)
    if not isinstance(d, dict):
        d = {}
except (FileNotFoundError, json.JSONDecodeError):
    d = {}

d[num] = {"sig": sig, "outcome": outcome, "unresolved": int(unresolved)}

# Atomic write. A truncating open() corrupts the file if interrupted mid-write, and the next
# sweep then fails to read it. Write a temp file in the same directory (os.replace is only
# atomic within one filesystem), fsync, then swap.
fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=".tmp")
try:
    with os.fdopen(fd, "w") as f:
        json.dump(d, f, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)
except BaseException:
    os.unlink(tmp)
    raise
PY
```

The state file is a cache, never a source of truth. If it is lost or unreadable the only cost is one
sweep with no skips — so recovery is always "start clean and carry on", never "stop and report an
error".

Prune entries for PRs that are no longer open so the file does not grow without bound.
