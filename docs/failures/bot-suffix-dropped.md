# Bot reviews that matched nothing

## Failure

A script looked for reviews by bots, to dismiss their old "changes requested" votes. It read them with `gh pr view --json reviews` and kept the logins that end in `[bot]`. It matched nothing, exited 0 and reported success, while the pull request stayed blocked.

`gh pr view` reads GitHub's GraphQL API, which returns bot logins without the `[bot]` suffix. Its review ids are also GraphQL ids, and the REST endpoint that dismisses reviews answers 404 to them.

## Reproduction

On a public pull request, 2026-12-25:

```console
$ gh api graphql -f query='{repository(owner:"cli",name:"cli"){pullRequest(number:15445){
    reviews(first:30){nodes{id author{login}}}}}}' \
    --jq '[.data.repository.pullRequest.reviews.nodes[]|{l:.author.login,id}]|unique_by(.l)'
[{"id":"PRR_kwDODKw3uc8AAAABg-K2Nw","l":"copilot-pull-request-reviewer"}]

$ gh api repos/cli/cli/pulls/15445/reviews --jq '[.[]|{l:.user.login,id}]|unique_by(.l)'
[{"id":6507640375,"l":"copilot-pull-request-reviewer[bot]"}]
```

## Guardrail

[`bash-guard`](../../plugins/agent-workflows/hooks/bash-guard.mjs) blocks `gh pr view --json reviews` and names the REST endpoint. [`bot-review-dismissal.md`](../../shared/bot-review-dismissal.md) has the full recipe for the skills.

The guard does not cover `gh pr list --json reviews` or a GraphQL query written by hand. It also blocks harmless uses of the field, such as counting reviews. For those, put `BASH_GUARD=off` in front of the command.

## Regression test

"bash-guard blocks commands that fail silently" in [`scripts/hooks.test.mjs`](../../scripts/hooks.test.mjs).
