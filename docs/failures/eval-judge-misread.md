# An eval judge that failed correct answers

## Failure

In the first run of the [evals](../evals/README.md), a check for a test that can never fail scored 0 out of 10, with and without the plugin. The replies had found the problem. One had the heading "The test cannot fail".

The rubric said "PASS if the report says that the search test cannot fail". The judge, Claude Haiku 4.5, voted FAIL three times out of three on replies that said exactly that. Two other rubrics had the same problem. The scores looked like a real weakness of the skill.

## Reproduction

Judge the reply above with that rubric and `--judge-model claude-haiku-4-5`. Model output varies, so the votes can differ.

## Guardrail

- The rubrics no longer use "fail" for anything except the verdict, and they say what does not count against a reply.
- [`run-evals.mjs`](../../scripts/run-evals.mjs) uses Claude Sonnet 5.6 as the judge.
- A check that fails in every run of both arms is a reason to read the judged replies before publishing. They are under `evidence` in the file that `run-evals.mjs` writes. The published results have only the counts.

## Regression test

None. Nothing detects a bad rubric by itself.
