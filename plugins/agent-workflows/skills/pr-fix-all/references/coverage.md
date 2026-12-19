# Executing the Coverage Plan (§ 2.7)

**Only run if** a Coverage Plan was built in § 1.4.2 (in `references/gathering.md`).

For each file in the Coverage Plan, dispatch the **`coverage-test-writer`** agent in parallel (one per file) with:

```
Task: Close coverage gap for <file>

Context:
- Worktree: <path that start printed>. Work only in that folder.
- File: <path>
- Uncovered new lines: <line ranges from the Coverage Plan>
- Current coverage: <actual>% (the percentage read in the Coverage Plan)
- Required threshold: <threshold>% (the CI-configured gate read in the Coverage Plan)

The agent will write minimum tests for those uncovered lines and may refactor the source for testability (extract function, inject dependency, split unit, promote helper visibility) when the refactor unlocks coverage without changing observable behavior. The agent's own constraints apply — no behavior changes, blast-radius cap on refactors.
```

**Verification loop** — after writing all planned tests:

```bash
# Run tests and capture coverage
# TypeScript: npx jest --coverage --coverageReporters=text-summary
# Python: pytest --cov=<module> --cov-report=term-missing
# Go: go test ./... -coverprofile=coverage.out && go tool cover -func=coverage.out
# Swift: xcodebuild test ... (check coverage report)
```

Compare the resulting percentage against the threshold recorded in the Coverage Plan. Do not push for this. After the push in § 3.2, confirm the CI coverage check itself flipped green:

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks $PR_NUM --json name,bucket --jq '.[] | select(.name | test("cov"; "i"))'
```

If the local result is still below the threshold after the first round of tests:
1. Re-run the coverage tool to see the remaining uncovered lines
2. Write additional targeted tests for those lines
3. Repeat until it is reached — no size limit. Auto-write coverage tests to whatever extent is needed to close the gap.

**Coverage tests and supporting refactors are auto-written.** Do NOT ask the user before writing tests OR refactoring source for testability when the Coverage Plan needs it. Dispatch coverage-test-writer per file and let it run. The agent's own boundaries (no behavior changes, refactor blast-radius cap, no test renaming) are the only checks — gap size is not a stopping condition.

## Without the `coverage-test-writer` agent

The agent ships with the `agent-workflows` Claude Code plugin. When it is not installed, dispatch a
general-purpose subagent per file with the task text above plus these rules. Without subagents, work
through the files one at a time yourself under the same rules.

1. Read the source and its existing test file. No test file: match the conventions of sibling tests.
2. Write the minimum tests that execute the uncovered lines, one per logical branch or case, with
   realistic inputs and the project's own framework and style.
3. If the lines cannot be reached from outside the unit, apply the smallest refactor that unlocks them,
   then test.
4. Run the new tests. After a refactor, also run the full test suite of the affected module.

Limits:

- No change to observable behavior. If one is needed, stop on that file and report it.
- A refactor touches the target file plus at most 1-2 direct callers. Wider than that: stop, and
  escalate per § 2.4.1 in `SKILL.md`.
- Add tests only; never rename existing ones. Leave lines that are already covered alone.
- Prefer real instances and injected dependencies over mocks, unless the test file already mocks heavily.
