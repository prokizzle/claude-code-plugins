# CI Log Triage (Step 4.1)

A failing GitHub Actions log is tens of thousands of tokens, and the main thread needs perhaps
twenty lines of it. Reading it here pins that payload into every later turn of the caller's session;
reading it in a subagent throws the payload away and keeps the answer.

Dispatch one agent per failing check, in parallel, with `model: "haiku"` (`"sonnet"` if the failure
looks like a genuine test regression rather than a build or lint error):

```
Agent(
  description: "Triage CI failure",
  model: "haiku",
  prompt: """
    PR #<number>, failing check "<name>", link <link>.

    Run:
      RUN_ID=$(echo "<link>" | grep -oE 'runs/[0-9]+' | cut -d/ -f2)
      gh run view "$RUN_ID" --log-failed

    The trailing path segment of the link is the JOB id, not the run id — `gh run view` 404s on it,
    which is why the run id is extracted above.

    Read the log yourself and reply with ONLY:
      FAILURE: <one line — the error, quoted exactly, shortest decisive line>
      FILE: <path:line the failure points at, or "unknown">
      CAUSE: <one or two lines of root cause>
      FIX: <one or two lines — what to change>
      FLAKE: <yes|no — yes only if the log shows a timeout, network error, or a known-flaky retry>

    Do not paste the log. Do not edit any file. Keep the whole reply under 20 lines.
  """
)
```

The main thread acts on those five fields. If a diagnosis comes back `unknown`/`unknown`, dispatch
**one** retry with `model: "sonnet"` and a note to widen the search to setup and dependency steps.
Still unknown after that: mark `blocked: CI failure not diagnosable from logs` and continue — do not
start reading the log here to "check for yourself".

`FLAKE: yes` counts as one of the two attempts in the Step 4 auto-skip rules; re-running a flaky job
is not a fix.

## No subagents in your agent

Keep the log out of the conversation: write it to a file and read only the decisive lines.

```bash
LOG=$(mktemp)
RUN_ID=$(echo "<link>" | grep -oE 'runs/[0-9]+' | cut -d/ -f2)
gh run view "$RUN_ID" --log-failed > "$LOG"
grep -nE 'error|Error|ERROR|FAIL|failed' "$LOG" | head -20
tail -n 40 "$LOG"
```

Then fill in the same five fields yourself and continue. One wider search of the same file replaces the
`sonnet` retry. Still unknown after that: same `blocked` outcome. Never print the whole file.
