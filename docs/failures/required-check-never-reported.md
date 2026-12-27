# A required check that never reported

## Failure

`main` required a status check named `ci`, and no workflow produced one. Every pull request stayed `BLOCKED`, and only an admin override could merge it. GitHub shows a check that never reports as "expected", which looks the same as one that is still waiting to run.

## Reproduction

Not run again: `main` no longer requires any status check. To see it in a test repository:

1. Require a status check named `ci` on the default branch.
2. Open a pull request with no workflow that has a job of that name.
3. Run `gh pr view <number> --json mergeStateStatus`. It stays `BLOCKED`.

A path filter gives the same result. GitHub does not report a check whose workflow was skipped by its filter.

## Guardrail

[`ci.yml`](../../.github/workflows/ci.yml) has one job named `ci`. It runs on every pull request, without a path filter. Its concurrency group uses the pull request number, because two forks can have branches with the same name and would cancel each other's run.

This does not make the check required. That is a repository setting.

## Regression test

[`scripts/ci-workflow.test.mjs`](../../scripts/ci-workflow.test.mjs) fails if the job is renamed or a path filter is added.
