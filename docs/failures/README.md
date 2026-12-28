# Failures

Mistakes that agents made here, and what now stops each one from coming back. All of them failed quietly: nothing printed an error that led to the cause.

| Failure | Guardrail |
|---|---|
| [A required check that never reported](required-check-never-reported.md) | CI job named `ci`, with no path filter |
| [Bot reviews that matched nothing](bot-suffix-dropped.md) | `bash-guard` |
| [A Linear filter that always returned nothing](linear-state-type-filter.md) | `bash-guard` |
| [A glob that shrank to one file](unquoted-glob.md) | `bash-guard` |
| [An exit status that belonged to `tail`](exit-status-of-tail.md) | `bash-guard` |
| [A guard that read quotes wrong](guard-read-raw-json.md) | A parser in place of text matching |
| [An eval judge that failed correct answers](eval-judge-misread.md) | A stronger judge, and reading the judged replies |

## Adding one

Write an entry when a mistake could happen again and a rule, hook or test can stop it. A loud failure rarely needs one: the agent sees the error and corrects itself.

Each entry has four parts:

1. **Failure**: what happened, and why nobody noticed.
2. **Reproduction**: commands that show it, with their output. Say so if you could not run them again.
3. **Guardrail**: what stops it now, and what that does not cover.
4. **Regression test**: the test that fails if the guardrail breaks. Say so if there is none.
