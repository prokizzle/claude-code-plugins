---
name: pr-fix-all
description: Use when a PR has unresolved review comments from CodeRabbit, GitHub Copilot, or human reviewers, OR when PR checks, SonarQube quality gate, or deploys are failing — gathers all feedback plus CI/deploy/SonarQube failures, diagnoses root causes, and fixes everything (including large refactors when the root cause requires them — does not defer "broader" or "out of scope" fixes to backlog) using subagent-driven-development
---

# PR Fix All

Gather every unresolved review comment on the current PR (CodeRabbit, Copilot, human reviewers), plus failed CI checks and deploy failures, diagnose root causes, and systematically fix them all.

## Prerequisites

- `gh` CLI authenticated (`gh auth status`)
- Current branch has an open PR
- At least one review with unresolved comments, OR failing checks/deploys

## Phase 1: Gather All Review Feedback

### 1.1 Find the PR

```bash
PR_NUM=$(gh pr list --head "$(git branch --show-current)" --state open --json number --jq '.[0].number')
```

If no PR found, ask user to create one first.

### 1.2 Fetch CodeRabbit Reviews

**Preferred: Use CodeRabbit MCP tools** (faster, structured, no GraphQL parsing):

```
mcp__coderabbitai__get_coderabbit_reviews({ pullRequest: PR_NUM })
```

This returns all CodeRabbit reviews with structured data. For each review, get detailed comments:

```
mcp__coderabbitai__get_review_comments({ reviewId: REVIEW_ID })
```

For individual comment details (including the agent prompt):

```
mcp__coderabbitai__get_comment_details({ commentId: COMMENT_ID })
```

For each unresolved comment, extract:
- **Agent prompt** from the `🤖 Prompt for AI Agents` section
- **Severity** from header pattern `_([^_]+)_ \| _([^_]+)_`
- **File path** and **line numbers**
- **Description** (fallback if no agent prompt)

**Fallback: Raw GraphQL** (if CodeRabbit MCP is unavailable):

> **Important**: Always prefix `gh api` with `NO_COLOR=1` when saving output to a temp file for programmatic parsing. Without it, `gh` embeds ANSI color escape codes in the JSON, causing `json.load` to fail with a parse error.

```bash
NO_COLOR=1 gh api graphql -f query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes {
          id
          isResolved
          comments(first: 10) {
            nodes {
              author { login }
              body
              path
              line
              startLine
            }
          }
        }
      }
    }
  }
}' -f owner=OWNER -f name=REPO -F number=$PR_NUM
```

Filter threads where:
- `isResolved == false`
- Author is `coderabbitai`, `coderabbit[bot]`, or `coderabbitai[bot]`

### 1.3 Fetch Copilot Reviews

```bash
npx agent-reviews --pr $PR_NUM --bots-only --unresolved --json \
  | jq '[.[] | select(.author | test("copilot"; "i"))]'
```

For each comment, extract:
- **Suggestion** (look for code blocks with suggested changes)
- **Description** of the issue
- **File path** and **line numbers**
- **Comment ID** (numeric, for reply+resolve in Phase 3.4)

**Fallback** (if `agent-reviews` unavailable): use the same GraphQL query from 1.2, filter by author `copilot` or `github-copilot[bot]`.

### 1.4 Fetch CodeQL / GitHub Code Quality Reviews

Same GraphQL query from 1.2, filter threads where:
- `isResolved == false`
- Author is `github-code-scanning[bot]`, `github-advanced-security[bot]`, or `lgtm-com[bot]`

Also fetch code scanning alerts directly:

```bash
NO_COLOR=1 gh api repos/{owner}/{repo}/code-scanning/alerts?ref=$(git branch --show-current) \
  --jq '.[] | select(.state == "open") | {rule: .rule.id, severity: .rule.security_severity_level // .rule.severity, description: .rule.description, path: .most_recent_instance.location.path, start_line: .most_recent_instance.location.start_line, end_line: .most_recent_instance.location.end_line}'
```

For each alert/thread, extract:
- **Rule ID** (e.g., `js/sql-injection`, `py/command-line-injection`)
- **Severity** (critical, high, medium, low — use CodeQL's own severity)
- **Description** and suggested fix
- **File path** and **line numbers**

Severity mapping:
- CodeQL critical/high → 🔴 CRITICAL (security vulnerabilities)
- CodeQL medium → 🟠 HIGH
- CodeQL low/note → 🟡 MEDIUM

### 1.4.1 Fetch Human Reviews

```bash
npx agent-reviews --pr $PR_NUM --humans-only --unresolved --json
```

For each comment, extract:
- **Reviewer name** (`author` field)
- **Comment body**
- **File path** and **line numbers**
- **Whether it's a suggestion** (look for GitHub suggestion blocks)
- **Comment ID** (numeric, for reply+resolve in Phase 3.4)

**Fallback** (if `agent-reviews` unavailable): use the same GraphQL query from 1.2, filter by non-bot authors.

### 1.4.2 Fetch SonarQube Issues

**Detect SonarQube usage first** — skip this section entirely if the project doesn't use SonarQube:

```bash
# Check for SonarQube project config
SONAR_KEY=""
if [ -f sonar-project.properties ]; then
  SONAR_KEY=$(grep '^sonar.projectKey=' sonar-project.properties | cut -d= -f2)
fi

# Also check if a SonarQube check run exists on this PR
SQ_CHECK=$(NO_COLOR=1 gh pr checks $PR_NUM --json name --jq '[.[] | select(.name | test("sonar|SonarQube|SonarCloud"; "i"))] | length')
```

If `SONAR_KEY` is empty AND `SQ_CHECK` is 0, skip this section.

**Step 1: Check quality gate status first** — this determines whether to fetch issues or a coverage plan (or both):

```
mcp__sonarqube__get_project_quality_gate_status({ pullRequestKey: PR_NUM })
```

Inspect the returned `conditions` array. Note which conditions have `status: "ERROR"`:
- **Issue-based conditions** (`new_blocker_violations`, `new_critical_violations`, `new_vulnerabilities`, `reliability_rating`, `security_rating`, etc.) → fetch issues below
- **Coverage conditions** (`new_coverage`, `new_line_coverage`, `new_branch_coverage`) → trigger Coverage Plan (§ 1.4.3)
- **Other conditions** (`new_duplicated_lines_density`, `open_issues`, etc.) → note in unified list but do not auto-fix

**Step 2: Fetch issues** (for issue-based gate failures and general SQ scan):

**Primary — SonarQube CLI** (if `sonar` is on PATH and `SONAR_KEY` is known):

```bash
sonar list issues -p "$SONAR_KEY" --pr "$PR_NUM" --statuses OPEN --format json
```

**Fallback — SonarQube MCP** (if `mcp__sonarqube__*` tools are available in this session):

```
mcp__sonarqube__search_issues({ pullRequest: PR_NUM, statuses: ["OPEN", "CONFIRMED"] })
```

**Second fallback — GitHub check annotations** (always available when SQ posts GitHub checks):

```bash
# Find the SonarQube check run ID
SQ_RUN_ID=$(NO_COLOR=1 gh pr checks $PR_NUM --json name,link \
  --jq '[.[] | select(.name | test("sonar|SonarQube|SonarCloud"; "i"))][0].link | split("/") | .[-1]')

# Fetch per-file annotations (max 50 per check run)
if [ -n "$SQ_RUN_ID" ]; then
  NO_COLOR=1 gh api "repos/{owner}/{repo}/check-runs/$SQ_RUN_ID/annotations"
fi
```

For each issue found, extract:
- **Rule key** (e.g., `java:S2077`, `python:S2077`)
- **Severity** (BLOCKER, CRITICAL, MAJOR, MINOR, INFO)
- **Message** and remediation hint
- **File path** and **line number**

Severity mapping:
- SonarQube BLOCKER → 🔴 CRITICAL (always blocks quality gate)
- SonarQube CRITICAL/HIGH → 🟠 HIGH
- SonarQube MAJOR/MEDIUM → 🟡 MEDIUM
- SonarQube MINOR/LOW → 🔵 LOW
- SonarQube INFO → ⚪ INFO (do not add to unified list unless user requests)

### 1.4.3 SonarQube Coverage Gap Analysis

**Only run if** the quality gate check in § 1.4.2 found a failing coverage condition (`new_coverage`, `new_line_coverage`, or `new_branch_coverage`).

**Calculate the gap:**

```
gap_pct = errorThreshold - actualValue
# e.g. threshold=85, actual=72.3 → gap=12.7 percentage points
```

**Find uncovered files in the PR's new code:**

```
mcp__sonarqube__search_files_by_coverage({
  pullRequest: PR_NUM,
  maxCoverage: <errorThreshold - 1>   // files below the required threshold
})
```

**Drill into each returned file for uncovered line ranges:**

```
mcp__sonarqube__get_file_coverage_details({
  key: "<projectKey>:<filePath>",
  pullRequest: PR_NUM
})
```

**Build a Coverage Plan** — a structured list of test-writing tasks, one per file:

```
Coverage Plan for PR #123 — gap: 12.7pp (need 85%, have 72.3%)

File                        | Uncovered new lines        | Est. tests needed
src/api/handler.ts          | 45-52, 67, 89-93           | 3
src/services/processor.ts   | 112-134                    | 2
src/utils/parser.ts         | 18, 34-38                  | 2
```

Add a single entry in the unified issue list representing the coverage gate:

```
| N | SonarQube | 🔴 CRITICAL | Coverage gate failing: 72.3% of new code covered (need 85%) | — |
```

This Coverage Plan entry is handled in Phase 2.7 (not the standard sonar-fix-issue flow).

### 1.5 Fetch Failed PR Checks

```bash
NO_COLOR=1 gh pr checks $PR_NUM --json name,state,bucket,description,link --jq '.[] | select(.bucket == "fail")'
```

For each failed check, extract:
- **Check name** (e.g., `Build`, `Lint`, `Type Check`, `Tests`)
- **Failure description** from the check output
- **Details URL** for the full log (format: `https://github.com/{owner}/{repo}/actions/runs/{RUN_ID}/jobs/{JOB_ID}`)

Then fetch the actual failure logs:

```bash
# Extract the numeric run ID from the link URL
RUN_ID=$(echo "$LINK" | grep -oE 'runs/[0-9]+' | grep -oE '[0-9]+')
gh run view "$RUN_ID" --log-failed 2>/dev/null | tail -100
```

Categorize failures:
- **Build errors** (compilation, type errors, missing imports) → 🔴 CRITICAL
- **Test failures** (failing assertions, timeouts) → 🔴 CRITICAL
- **Lint/format violations** (ESLint, SwiftFormat, Prettier) → 🟡 MEDIUM
- **Other check failures** → 🟠 HIGH

### 1.6 Fetch Failed Deploys

Check for Vercel or other deploy failures:

```bash
# GitHub deployment statuses — export NO_COLOR so all gh api calls in this block suppress ANSI
export NO_COLOR=1

COMMIT_SHA=$(gh api repos/{owner}/{repo}/pulls/$PR_NUM/commits --jq '.[0].sha')
DEPLOY_ID=$(gh api "repos/{owner}/{repo}/deployments?sha=$COMMIT_SHA" \
  --jq '.[] | select(.environment == "Preview") | .id' | head -1)

if [ -n "$DEPLOY_ID" ]; then
  gh api "repos/{owner}/{repo}/deployments/$DEPLOY_ID/statuses" \
    --jq '.[0] | select(.state == "failure" or .state == "error") | {state, description, log_url}'
fi
```

If Vercel MCP is available, also use:
- `get_deployment` — fetch deployment details for the PR's latest commit
- `get_deployment_build_logs` — get the full build log output

For each failed deploy, extract:
- **Deploy environment** (Preview, Production)
- **Error message** from build logs
- **Root file/line** if parseable from the error output (e.g., `Error: src/page.tsx(42,5)`)

Deploy failures are always 🔴 CRITICAL — they block preview and merge.

### 1.7 Build Unified Issue List

Combine all sources into a single list, sorted by severity:

```
PR #123 — Unresolved Issues

| # | Source | Severity | Issue | File:Line |
|---|--------|----------|-------|-----------|
| 1 | Deploy | 🔴 CRITICAL | Build failed: Cannot find module './missing' | src/page.tsx:3 |
| 2 | CI: Tests | 🔴 CRITICAL | test "login flow" assertion failed | src/__tests__/auth.test.ts:42 |
| 3 | CodeQL | 🔴 CRITICAL | js/sql-injection: Query built from user input | src/api/query.ts:18 |
| 4 | SonarQube | 🔴 CRITICAL | java:S2077 SQL injection in query builder | src/api/query.ts:24 |
| 5 | CodeRabbit | 🔴 CRITICAL | Auth check inverted | src/auth.ts:42 |
| 6 | Copilot | 🟠 HIGH | Missing null check | src/api/handler.ts:89 |
| 7 | CodeQL | 🟠 HIGH | js/prototype-pollution | src/utils.ts:55 |
| 8 | SonarQube | 🟠 HIGH | python:S2259 Null dereference | src/utils.ts:71 |
| 9 | Human (@alice) | 🟠 HIGH | Race condition in cache | src/cache.ts:15 |
| 10 | CI: Lint | 🟡 MEDIUM | ESLint: no-unused-vars | src/utils.ts:3 |
| 11 | SonarQube | 🟡 MEDIUM | python:S3776 Cognitive complexity too high | src/services/processor.ts:88 |
| 12 | CodeRabbit | 🟡 MEDIUM | Unused import | src/utils.ts:3 |
| 13 | Copilot | 🔵 LOW | Naming convention | src/types.ts:12 |
```

Severity mapping:
- Deploy failures: always 🔴 CRITICAL (blocks preview/merge)
- CI build/test failures: 🔴 CRITICAL (blocks merge)
- CI lint/format: 🟡 MEDIUM
- SonarQube BLOCKER: 🔴 CRITICAL; CRITICAL/HIGH: 🟠 HIGH; MAJOR/MEDIUM: 🟡 MEDIUM; MINOR/LOW: 🔵 LOW; INFO: omit
- CodeRabbit: use their severity header (🔴 Critical/High → CRITICAL, 🟠 Medium → HIGH, etc.)
- Copilot: treat suggested changes as HIGH, informational as MEDIUM
- Human: treat requested changes as HIGH, comments as MEDIUM, suggestions as LOW

**Deduplication**: If a CI failure and a review comment point to the same file:line, merge them into one issue and note both sources.

### 1.8 Record in Thinking-Graph

Use the `think` tool to record the gathered state:

```
think({
  thought: "PR #<NUM> has <N> unresolved issues: <breakdown by source and severity>",
  type: "code_fact",
  thoughtNumber: 1,
  totalThoughts: 3,
  nextThoughtNeeded: true
})
```

### 1.9 Request CodeRabbit Full Review (if few/no CodeRabbit comments)

If the PR has no CodeRabbit review yet, or the existing review is stale (older than the latest push), trigger a fresh review using the **`coderabbit:code-reviewer`** agent:

Dispatch the `coderabbit:code-reviewer` agent with:
- The PR number and repo context
- Instruction to perform a thorough review

This ensures we have the most current CodeRabbit analysis before fixing. Wait for the review to complete, then re-fetch comments via MCP (Step 1.2).

### 1.10 Present and Confirm

Show the unified table to the user. Ask:

> Found **N** unresolved issues (V check/deploy failures, W CodeQL, X SonarQube, Y CodeRabbit, Z Copilot, A human).
>
> 1. **Fix all** — diagnose and fix every issue using subagent-driven-development
> 2. **Fix critical/high only** — skip medium and low severity
> 3. **Review each** — approve/skip per issue
> 4. **Cancel**

## Phase 1.5: Update Branch and Resolve Conflicts

Before diagnosing or fixing any review issues, ensure the branch is up to date with the default branch. Stale branches cause false CI failures and merge conflicts that waste fix effort.

### 1.5.1 Check Branch Status

```bash
# Detect default branch
DEFAULT_BRANCH=$(gh repo view --json defaultBranchRef --jq '.defaultBranchRef.name')

# Fetch latest
git fetch origin "$DEFAULT_BRANCH"

# Check if branch is behind
BEHIND=$(git rev-list --count "HEAD..origin/$DEFAULT_BRANCH")
echo "Branch is $BEHIND commits behind origin/$DEFAULT_BRANCH"
```

### 1.5.2 Rebase onto Default Branch

If the branch is behind (BEHIND > 0):

```bash
git rebase "origin/$DEFAULT_BRANCH"
```

### 1.5.3 Resolve Merge Conflicts

If the rebase produces conflicts:

1. **List conflicted files:**
   ```bash
   git diff --name-only --diff-filter=U
   ```

2. **For each conflicted file**, read the conflict markers and resolve:
   - **Trivial conflicts** (whitespace, import ordering, lock files): resolve automatically using the incoming change + our additions
   - **Non-trivial conflicts** (both sides changed the same logic): read both versions, understand the intent, and merge intelligently. Use `mcp__auggie__codebase-retrieval` to understand the context of both changes if needed.
   - **Dangerous conflicts** (migrations, schema files, config): stop and ask the user before resolving

3. **After resolving each file:**
   ```bash
   git add <resolved-file>
   git rebase --continue
   ```

4. **If rebase becomes unrecoverable** (too many conflicts, unclear intent):
   ```bash
   git rebase --abort
   ```
   Ask the user whether to try a merge instead or to resolve manually.

### 1.5.4 Force-Push Updated Branch

After successful rebase:

```bash
git push --force-with-lease
```

Wait for CI to re-run on the updated branch before proceeding to Phase 2. Some "failures" from Phase 1.5 may resolve themselves after the rebase.

Re-fetch failed checks after CI completes:
```bash
# Wait briefly for CI to trigger, then check status
gh pr checks $PR_NUM --watch --fail-fast 2>/dev/null || true
gh pr checks $PR_NUM --json name,state --jq '.[] | select(.bucket == "fail" or .state == "PENDING")'
```

If all checks now pass and all review threads are resolved, the PR is ready — skip to Phase 3.3 (post summary).

---

## Phase 2: Diagnose and Fix

### 2.1 Root-Cause Each Issue via Reasoning

For CRITICAL and HIGH issues, use **`npx skills use obra/superpowers@systematic-debugging`** methodology combined with **`npx skills use feeling-mindful/feeling-mindful-plugins@reasoning`** (diagnose mode) for structured root-cause analysis:

The reasoning flow will:
1. **Recall** — check thinking-graph for prior knowledge about these files/patterns
2. **Frame** — record each issue as a `detection` node
3. **Reason** — read the affected code, trace the root cause, record as `code_fact` nodes
4. **Research** — if the root cause involves an unfamiliar API or library, use `research` tool
5. **Decide** — record the root cause + fix as a `decision` node with `addresses` edge to the detection

For MEDIUM and LOW issues, apply lightweight diagnosis:
1. Read the file and surrounding context
2. Hypothesize root cause
3. Verify the hypothesis explains the issue completely
4. Check for related instances of the same pattern

If the root cause reveals the issue is a symptom of a deeper problem, expand the fix scope.

### 2.2 Check for Relevant Skills

Use `recommend-skills` to find specialized skills that match the issue types:

```
recommend-skills({ area: "security" })      # For CodeQL security findings
recommend-skills({ verb: "audit" })          # For architectural issues
recommend-skills({ query: "accessibility" }) # For a11y findings
```

If a specialized skill exists (e.g., `security-review` for security issues, `axiom:accessibility-auditor` for a11y), invoke it for the relevant subset of issues before applying fixes.

For SonarQube issues specifically, invoke the **`sonar-fix-issue`** skill per rule:

```
sonar-fix-issue <rule-key> <file>:<line>
# e.g.: sonar-fix-issue java:S2077 src/api/query.ts:24
```

The skill looks up the rule definition via MCP before editing, ensuring the fix is correct per the SonarQube remediation guidance. Group multiple SonarQube issues in the same file into a single `sonar-fix-issue` invocation per file.

### 2.3 Create Implementation Plan

For each issue to fix, create a task:

```
Task N: Fix "[issue title]" in [file:line]
  Source: [Deploy|CI|CodeQL|CodeRabbit|Copilot|Human(@name)]
  Root cause: [from reasoning diagnose — the actual problem, not just the symptom]
  Fix strategy: [agent prompt if CodeRabbit, suggestion if Copilot, description if human, error fix if CI]
  Related issues: [other issues in same file or same pattern]
  Test: [how to verify the fix]
```

### 2.4 Dispatch Fixes via Subagent-Driven-Development

Use **`npx skills use obra/superpowers@dispatching-parallel-agents`** pattern when fixes are independent (different files, different subsystems). Use `npx skills use obra/superpowers@subagent-driven-development` workflow for the actual dispatch:

For each task (in severity order, CRITICAL first):

1. **Dispatch implementer subagent** with:
   - The specific issue details (file, line, description)
   - The root-cause diagnosis from 2.1
   - The fix instruction (agent prompt / suggestion / description)
   - Context: related code, imports, types

2. **Implementer applies the fix at the root cause**. Do NOT band-aid a symptom and leave the underlying problem to be filed as tech debt — that converts "fix it right" into "fix it later," which rarely happens. If the reviewer's comment or the CI failure points to a deeper structural problem, expand the fix to address the structure.

3. **Spec review**: Verify the fix addresses exactly what the reviewer asked for and the root cause it points to — no over-engineering beyond the root cause, no under-fixing that leaves the cause in place.

4. **Code quality review**: Standard quality gates. Refactored code must have tests proving behavior preservation.

5. **Mark task complete**, move to next issue

### 2.4.1 Escalating to a Larger Refactor (no scope-based deferral)

**Refactors are auto-actions, not deferrals.** When a fix requires more than the reviewer's literal suggestion — extracting a unit, splitting a class, threading a dependency, eliminating a duplicated pattern across files — do the refactor in this PR.

Trigger an escalation when any of these are true:

- The root-cause diagnosis (2.1) shows the bug is structural, not local
- A specialist agent (`sonarqube-issue-fixer`, `coverage-test-writer`) returns `STOPPED: <scope reason>`
- The same pattern appears in multiple files (DRY violation, copy-paste bug)
- A reviewer's comment names a refactor explicitly ("this whole module should be split", "extract this", "this needs a proper abstraction")

Escalation procedure:

1. **Frame the refactor as a plan node** in the thinking-graph (`type: "decision"`) with `addresses` edges to the detections it resolves.
2. **Dispatch `npx skills use obra/superpowers@subagent-driven-development`** with: the root cause, the target shape after the refactor, the files in scope, and the behavior-preservation contract (which tests must keep passing).
3. **Require behavior-preservation tests.** Either the existing test suite already covers the refactored behavior (verify by running it), or new characterization tests are written before the refactor lands.
4. **Update the PR title/description** if scope materially changed. Add a "Scope expanded" note: what was originally asked, what was actually done, why.
5. **Commit the refactor separately** from the targeted fixes when it's substantial: `refactor: <what>` followed by `fix: <original issue>`. Reviewers can read the refactor and the symptom-level fix as independent units.

Do NOT defer a refactor to Linear because it's "broader," "out of scope," or "too risky." Those are precisely the cases where backlog deferral creates the tech debt the user is trying to avoid. Only defer per the narrowed rules in § 3.5.

### 2.5 Handle Related Issues

If multiple issues touch the same file or same pattern:
- Group them into a single task to avoid conflicting edits
- Apply all fixes in one pass
- If the pattern repeats across multiple files, this is a refactor signal — escalate per § 2.4.1 to fix the pattern everywhere, not just on the lines reviewers happened to flag
- Note the grouping (and any refactor escalation) in the implementation plan

### 2.6 Run Build/Test

After all fixes applied:

```bash
# Detect project type and run appropriate checks
# TypeScript: npm test / npx tsc --noEmit
# Swift: tuist build / swift build
# Python: pytest
# Go: go test ./...
```

If tests fail, apply `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (diagnose mode) to the failure before continuing.

### 2.7 Execute Coverage Plan (if coverage gate is failing)

**Only run if** a Coverage Plan was built in § 1.4.3.

For each file in the Coverage Plan, dispatch the **`coverage-test-writer`** agent in parallel (one per file) with:

```
Task: Close coverage gap for <file>

Context:
- File: <path>
- Uncovered new lines: <line ranges from § 1.4.3>
- Current coverage on new code: <actualValue>%
- Required threshold: <errorThreshold>%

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

Then re-check the SonarQube quality gate (MCP, after pushing the branch):

```
mcp__sonarqube__get_project_quality_gate_status({ pullRequestKey: PR_NUM })
```

If the coverage condition is still failing after the first round of tests:
1. Re-run `sonar-coverage --pr $PR_NUM` to see the remaining gap on new code
2. Write additional targeted tests for the still-uncovered lines
3. Repeat until the gate passes — no size limit. Auto-write coverage tests to whatever extent is needed to close the gap.

**Coverage tests and supporting refactors are auto-written.** Do NOT ask the user before writing tests OR refactoring source for testability when the Coverage Plan needs it. Dispatch coverage-test-writer per file and let it run. The agent's own boundaries (no behavior changes, refactor blast-radius cap, no test renaming) are the only checks — gap size is not a stopping condition.

## Phase 3: Commit and Report

### 3.1 Single Consolidated Commit

```bash
git add <all-changed-files>
git commit -m "fix: resolve PR review comments and CI/deploy failures"
```

### 3.2 Push

Ask user: "Push changes?" If yes: `git push`

### 3.3 Post Summary Comment

```bash
gh pr comment $PR_NUM --body "$(cat <<'EOF'
## PR Issues Fixed

Resolved **N** issues across **M** files.

| # | Source | Issue | Status |
|---|--------|-------|--------|
| 1 | Deploy | Build failed: Cannot find module | ✅ Fixed |
| 2 | CI: Tests | login flow assertion failed | ✅ Fixed |
| 3 | CodeQL | js/sql-injection in query.ts | ✅ Fixed |
| 4 | SonarQube | java:S2077 SQL injection in query.ts | ✅ Fixed |
| 5 | SonarQube | Coverage gate: 72.3% → 86.1% on new code | ✅ Fixed (3 tests added) |
| 6 | CodeRabbit | Auth check inverted | ✅ Fixed |
| 7 | Copilot | Missing null check | ✅ Fixed |
| 8 | SonarQube | python:S3776 Cognitive complexity | ⏭️ Deferred → LIN-XXX |
| 9 | @alice | Race condition in cache | ✅ Fixed |
| 10 | CI: Lint | Unused var in utils | ✅ Fixed |

**Commit:** `<sha>`
**Branch:** `<branch>`

Root-cause diagnoses and fix reasoning recorded in thinking-graph.
EOF
)"
```

### 3.4 Resolve ALL CodeRabbit and Copilot Threads

> **Critical**: Open review threads block auto-merge regardless of whether the issue was fixed, deferred, or commented on. ALL CodeRabbit and Copilot threads must be closed before the PR can auto-merge.

Reply to each thread with the fix summary and resolve it — this closes the thread and leaves an audit trail:

```bash
# For each comment ID collected in Phase 1 (CodeRabbit + Copilot authors):
npx agent-reviews --pr $PR_NUM --reply <COMMENT_ID> "Fixed in <SHA>" --resolve

# For deferred issues, use a descriptive message:
npx agent-reviews --pr $PR_NUM --reply <COMMENT_ID> "Deferred to <LIN-XXX>" --resolve
```

Loop over all collected comment IDs. Do not filter by "fixed only" — resolve all of them.

If CodeRabbit MCP is available, also call it to keep CodeRabbit's own state in sync (optional):

```
mcp__coderabbitai__resolve_conversation({ conversationId: CONVERSATION_ID })
```

**Fallback** (if `agent-reviews` unavailable — e.g., you have thread node IDs from GraphQL instead of numeric comment IDs): use the GraphQL mutation directly:

```bash
NO_COLOR=1 gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}' -f threadId="$THREAD_ID"
```

### 3.4.1 Dismiss CodeRabbit Change Request

After resolving all review threads in 3.4, check whether CodeRabbit left a review-level `CHANGES_REQUESTED` state. This is a separate blocking flag — distinct from individual comment threads — that prevents auto-merge even when every thread is resolved.

```bash
OWNER_REPO=$(gh repo view --json nameWithOwner --jq '.nameWithOwner')
REVIEW_ID=$(NO_COLOR=1 gh pr view $PR_NUM --json reviews \
  --jq '[.reviews[] | select(.author.login | test("coderabbit"; "i")) | select(.state == "CHANGES_REQUESTED")] | last | .id // empty')

if [ -n "$REVIEW_ID" ]; then
  gh api -X PUT "repos/$OWNER_REPO/pulls/$PR_NUM/reviews/$REVIEW_ID/dismissals" \
    -f message="All review comments addressed in $(git rev-parse --short HEAD)"
fi
```

If `REVIEW_ID` is empty, skip silently. Do NOT dismiss a `CHANGES_REQUESTED` review before resolving all comment threads — the dismissal should be the final act after 3.4 is complete.

### 3.5 Create Linear Issues for Deferred Items and Resolve Their Threads

**Deferral is a last resort.** A deferred Linear "tech debt" issue rarely gets paid down — every deferral is a small bet that the right code can land later, and the cumulative loss is bad practice. Default to fixing properly via § 2.4.1 (escalate to refactor), not to filing.

**Allowed deferral reasons (narrow list):**

- The user explicitly chose to skip this issue in the Phase 1.10 confirmation
- The change requires a **product or design decision** that engineering can't make unilaterally (not "this is risky" — that's a refactor-with-tests problem; only genuine product/UX choices)
- An **external blocker** prevents the fix in this session (missing credentials, third-party API outage, dependency on an unreleased upstream version)

**Disallowed deferral reasons (these now trigger the refactor in § 2.4.1):**

- "Requires broader refactor" → do the refactor
- "Out of scope for this PR" → expand the scope, update the PR description
- "Too risky" → add behavior-preservation tests and do it

For every requested change that legitimately falls under the allowed list above, do both steps — in order:

#### Step A: Create a Linear issue

```bash
linear-cli issues create "PR #$PR_NUM: [issue summary]" \
  --team <TEAM_KEY> \
  --description "$(cat <<'EOF'
## Context
From PR #$PR_NUM review — this issue was identified but deferred.

**Source:** [CodeRabbit|Copilot|Human(@name)|CI|Deploy]
**File:** `path/to/file.ts:42`
**Original comment:** [paste the review comment or error message]

## Why Deferred
[Reason: out of scope / requires broader refactor / needs discussion / too risky for this PR]

## Root-Cause Diagnosis
[From Phase 2.1 reasoning analysis — what the actual problem is]

## Suggested Fix
[From the reviewer's suggestion or the agent's diagnosis]
EOF
)" \
  --labels "tech-debt" \
  --priority 3 \
  --quiet --no-pager
```

If `linear-cli` fails, use the Linear MCP `save_issue` tool instead.

**Every deferred requested change MUST get a Linear issue.** No silent skips.

Record the Linear issue ID in the PR summary comment (the `⏭️ Deferred → LIN-XXX` column).

#### Step B: Resolve the thread

After creating the Linear issue, resolve the GitHub review thread so it does not block auto-merge:

```bash
NO_COLOR=1 gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}' -f threadId="$THREAD_ID"
```

The thread resolution in step 3.4 covers all CodeRabbit/Copilot threads in bulk — this step ensures deferred human reviewer threads are also resolved after their Linear issue is created.

### 3.6 Final Merge-Gate Verification

Before declaring the PR fix complete, verify zero unresolved comments remain. Do not rely on having run the triage correctly — confirm it:

```bash
# Must return [] to proceed
REMAINING=$(npx agent-reviews --pr $PR_NUM --unresolved --json)
echo "$REMAINING" | jq 'length'
```

If `length` > 0: loop back to 3.4 for the remaining comments. Do not post the fix summary to Linear or tell the user the PR is ready until this returns empty.

Also verify no blocking CodeRabbit review slipped through:

```bash
NO_COLOR=1 gh pr view $PR_NUM --json reviews \
  --jq '[.reviews[] | select(.author.login | test("coderabbit"; "i")) | select(.state == "CHANGES_REQUESTED")] | length'
```

If > 0: re-run the dismissal from 3.4.1.

**PR is ready to merge only when both checks return 0/`[]`.**

### 3.7 Record Learnings in Thinking-Graph

Use `learn` tool to persist patterns found during the fix cycle:

```
learn({
  content: "<pattern or insight>",
  type: "pattern",  // or "insight", "tech_debt"
  relates: [
    { type: "addresses", targetId: "<detection nodeId from Phase 2.1>" }
  ]
})
```

- If multiple issues had the same root cause → record as `pattern`
- If a fix revealed a systemic issue → record as `tech_debt` with severity/effort/impact
- If a reviewer's feedback taught something new → record as `insight`
- If a CodeRabbit rule repeatedly fires → record as `pattern` noting which rule and the project's idiomatic fix

## Execution Strategy

| Task | Method | Fallback |
|------|--------|----------|
| Find PR | `gh pr list --head $(git branch --show-current)` | — |
| Update branch | `git fetch && git rebase origin/<default>` | `git merge` |
| Resolve conflicts | Auto-resolve trivial; ask user for dangerous | — |
| Force-push rebased branch | `git push --force-with-lease` | — |
| Fetch CodeRabbit reviews | `mcp__coderabbitai__get_coderabbit_reviews` | GraphQL via `gh api` |
| Fetch CodeRabbit comment details | `mcp__coderabbitai__get_comment_details` | GraphQL via `gh api` |
| Trigger fresh CodeRabbit review | `coderabbit:code-reviewer` agent | — |
| Resolve CodeRabbit threads | `mcp__coderabbitai__resolve_comment` | GraphQL mutation |
| Fetch Copilot reviews | `npx agent-reviews --pr ... --bots-only --unresolved --json` \| jq copilot filter | GraphQL via `gh api` |
| Fetch human reviews | `npx agent-reviews --pr ... --humans-only --unresolved --json` | GraphQL via `gh api` |
| Reply + resolve review threads | `npx agent-reviews --reply <id> "Fixed in <SHA>" --resolve` | GraphQL `resolveReviewThread` mutation |
| Dismiss CodeRabbit CHANGES_REQUESTED | `gh api -X PUT repos/.../reviews/$REVIEW_ID/dismissals` | — |
| Final unresolved check | `npx agent-reviews --pr $PR_NUM --unresolved --json` → must return `[]` | — |
| Fetch CodeQL alerts | `gh api repos/.../code-scanning/alerts` | — |
| Detect SonarQube usage | `sonar-project.properties` exists + `gh pr checks` name match | — |
| SonarQube quality gate | `mcp__sonarqube__get_project_quality_gate_status` | — |
| Fetch SonarQube issues | `sonar list issues -p <key> --pr <num>` | SonarQube MCP → check annotations |
| Fix SonarQube issues | `sonar-fix-issue` skill (looks up rule via MCP) | Read rule docs + Edit |
| Coverage gap analysis | `mcp__sonarqube__search_files_by_coverage` + `get_file_coverage_details` | `sonar-coverage --pr <num>` |
| Write coverage tests | Subagent per file with uncovered line ranges (§ 2.7) | — |
| Fetch failed checks | `gh pr checks` + `gh run view --log-failed` | — |
| Fetch deploy failures | `gh api` + Vercel MCP (if available) | — |
| Root-cause diagnosis | `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (diagnose mode) | Lightweight manual diagnosis |
| Find specialized skills | `recommend-skills` (thinking-graph) | — |
| Fix implementation | `npx skills use obra/superpowers@subagent-driven-development` | Sequential editing |
| Create Linear issues | `linear-cli issues create` | Linear MCP `save_issue` |
| Record learnings | `learn` (thinking-graph) | — |
