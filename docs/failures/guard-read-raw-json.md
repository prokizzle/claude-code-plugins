# A guard that read quotes wrong

## Failure

`bash-guard` stops the [glob](unquoted-glob.md), [bot review](bot-suffix-dropped.md) and [Linear](linear-state-type-filter.md) mistakes. In version 1.0.0 it was wrong in both directions:

- It blocked `rg foo --glob "*.md"`, which is quoted correctly.
- It blocked text that only mentions a bad command, such as a commit message or a heredoc.
- It allowed `gh -R o/r pr view 1 --json reviews`, because it looked for the exact text `gh pr view`.

A hook gets the command as JSON, where `"` is written `\"`. The guard matched patterns against that raw text, so it saw a value that starts with a backslash instead of a quote. It also could not tell a command from text about a command.

The hook's tests passed the whole time. They had a glob in single quotes, which JSON does not change, and none in double quotes.

## Reproduction

With version 1.0.0 of the plugin:

```console
$ printf '%s' '{"tool_input":{"command":"rg foo --glob \"*.md\""}}' | sh hooks/bash-guard.sh; echo $?
BLOCKED: unquoted glob in a search filter ...
2
```

## Guardrail

The shell script now only decides whether a rule could apply. [`bash-guard.mjs`](../../plugins/agent-workflows/hooks/bash-guard.mjs) then decodes the JSON and splits the command into words, with quotes, heredocs and nested commands understood. The rules look at the program and its arguments, not at text.

Most calls stop at the shell script, which takes about 5 ms. The others take about 30 ms. The parser is not a full shell. It does not understand `case` patterns, and it does not check a script that is passed to `bash` as a heredoc.

The first version of that parser had the same kind of bug: it misread a `)` or an apostrophe in a heredoc inside `$(...)`, which is how agents often write commit messages. A review found it before release. Those commands are now tests too.

## Regression test

"bash-guard allows globs that the shell will not expand" and "bash-guard allows text that only mentions a bad command" in [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs).
