# Closing a Coverage Gap Without the `coverage-test-writer` Agent (Step 4.5)

The agent ships with the `agent-workflows` Claude Code plugin. When it is not installed, dispatch a
general-purpose subagent per file with the same inputs and the rules below. Without subagents, work
through the files one at a time yourself under the same rules.

Inputs per file: the PR's worktree (work only in that folder), source path, uncovered line ranges, current coverage %, threshold %.

1. Read the source and its existing test file. No test file: match the conventions of sibling tests.
2. Write the minimum tests that execute the uncovered lines, one per logical branch or case, with
   realistic inputs and the project's own framework and style.
3. If the lines cannot be reached from outside the unit, apply the smallest refactor that unlocks them
   (extract a function, inject a dependency, split a unit, promote a helper's visibility), then test.
4. Run the new tests. After a refactor, also run the full test suite of the affected module.

Limits:

- No change to observable behavior. If one is needed, stop on that file and report it.
- A refactor touches the target file plus at most 1-2 direct callers. Wider than that: stop, and
  handle it through Step 4.6.
- Add tests only; never rename existing ones. Leave lines that are already covered alone.
- Prefer real instances and injected dependencies over mocks, unless the test file already mocks heavily.
- No cap on the number of test lines, and no approval prompt.
