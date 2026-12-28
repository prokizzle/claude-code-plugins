# An exit status that belonged to `tail`

## Failure

To keep output short, an agent ran checks as `<command> | tail -5; echo "exit=$?"`. In a pipeline `$?` is the status of the last command. That is `tail`, which succeeds whatever it reads. One run printed `Found 3 errors` and then `exit=0`.

Nobody noticed, because the label says what the agent meant and not what the shell reports. The error text may also be outside the lines that `tail` keeps, and then `exit=0` is all that is left.

## Reproduction

The same in bash and zsh:

```console
$ sh -c 'echo "1 failed"; exit 1' | tail -5; echo "exit=$?"
1 failed
exit=0
$ set -o pipefail; sh -c 'echo "1 failed"; exit 1' | tail -5; echo "exit=$?"
1 failed
exit=1
```

## Guardrail

[`bash-guard`](../../plugins/agent-workflows/hooks/bash-guard.mjs) blocks a command that reads `$?` directly after a pipeline that ends in `tail` or `head`. It suggests saving the output to a file or using `pipefail`. It allows any command that mentions `pipefail`, `PIPESTATUS` or `pipestatus`.

It covers only `tail` and `head`. After `| grep -q passed` or `| node check.mjs`, the status of the last command is often the one that is wanted.

I replayed past commands from my own sessions that contain `$?` and read every one that the rule blocked. In each, the label or the use of `$?` was about the command before `tail` or `head`.

It does not catch:

- `<command> | tail -5 && git push`, which has the same cause: the push runs after a failed command
- a pipeline inside `$(...)` whose status is read outside it
- a script that is written to a file first, or passed to a shell as a heredoc

**Why it blocks and does not add `pipefail`:** a repair can be lost when another hook rewrites the same command ([details](unquoted-glob.md#what-the-guard-got-wrong)), and then the wrong status would come back without an error. With `head`, `pipefail` can also report 141 for a command that did nothing wrong.

## Regression test

In [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs): "bash-guard blocks an exit status that belongs to tail or head" and "bash-guard allows an exit status that belongs to the right command".
