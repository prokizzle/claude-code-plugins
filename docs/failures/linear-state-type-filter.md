# A Linear filter that always returned nothing

## Failure

`linear-cli issues list --filter state.type=backlog` returned `[]` and exited 0. The agent concluded that the backlog was empty.

In that command's output, an issue's `state` has only a `name`. A filter on a key that does not exist matches nothing, and the tool gives no warning. The mistake is easy to make, because Linear's own API does have state types.

## Reproduction

Measured on a real team when the guard was written, and not run again for this entry:

| Command | Issues |
|---|---|
| `linear-cli issues list --state backlog` | 15 |
| `linear-cli issues list --filter state.type=backlog` | 0 |

## Guardrail

[`bash-guard`](../../plugins/agent-workflows/hooks/bash-guard.mjs) blocks `linear-cli` with `--filter state.type=` and says to use a state name.

It blocks the filter for every `linear-cli` command. `linear-cli triage list` does return state types, so the filter may work there. That has not been tested. The skills filter that output with `jq`, which the guard allows.

## Regression test

"bash-guard blocks commands that fail silently" and "bash-guard allows the recipes the skills document" in [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs).
