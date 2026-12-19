# Reading JSON out of `gh` reliably

Every `gh` invocation in these skills that emits JSON is prefixed with:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh ...
```

Both are required. This is not belt-and-braces.

## Why `NO_COLOR=1` alone is not enough

`NO_COLOR=1` is the convention most tools honour, but `CLICOLOR_FORCE=1` — which some shell setups
and tool managers export globally — takes precedence and forces colour even when stdout is a pipe.
When that happens, `gh --json` output arrives wrapped in ANSI escape sequences and every downstream
parse fails.

The failure is easy to misdiagnose because it is **shape-dependent**. Measured with
`CLICOLOR_FORCE=1` set:

| Output shape | Captured with `$(...)` | Result |
|---|---|---|
| Scalar — `--jq '.[0].number'` | `14057` | clean, parses fine |
| Object — `--jq '.[0] \| {n:.number}'` | `\033[1;38m{\033[m...` | **ANSI, parse fails** |
| Array — `--json number` with no `--jq` | `\033[1;37m[\033[m...` | **ANSI, parse fails** |

So a quick check against a scalar-returning command "proves" the environment is fine, while every
object- and array-shaped call in the same file is broken. Test the shape you actually use.

Symptom when it bites: `jq: parse error: Invalid numeric literal at line 1, column 2` — column 2
because the escape sequence precedes the opening `[` or `{`.

## Rules

- Prefix **every** `gh` call that emits JSON, not just the ones piped to external `jq`. Output
  captured into a shell variable is affected identically.
- `gh`'s built-in `--jq` does not exempt you. It colourises its own output when the result is
  JSON-shaped.
- Prefer `--jq` over piping to external `jq` where possible: one less process, and gh's `--jq`
  accepts exactly one filter argument (there is no `gh --arg`; pass variables to a real `jq`).
- Verify with `printf '%q'` on the captured value, not by eye. Escapes are invisible in normal
  terminal output — that is the whole problem.

```bash
# Confirm the environment is actually clean, using an object-shaped result:
V=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr list --state open --limit 1 --json number,isDraft \
      --jq '.[0] | {n:.number, d:.isDraft}' 2>/dev/null)
printf '%q\n' "$V"    # must print plain {"d":false,"n":NNNNN} with no \033
```
