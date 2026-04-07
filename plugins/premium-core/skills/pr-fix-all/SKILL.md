---
name: pr-fix-all
description: Use when a PR has unresolved review comments from CodeRabbit, GitHub Copilot, or human reviewers, OR when PR checks or deploys are failing — gathers all feedback plus CI/deploy failures, diagnoses root causes, and fixes everything using subagent-driven-development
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

Use the CodeRabbit autofix skill's thread-fetching approach:

> **Important**: Always prefix `gh api` with `NO_COLOR=1` when saving output to a temp file for programmatic parsing. Without it, `gh` embeds ANSI color escape codes in the JSON, causing `json.load` to fail with a parse error.

```bash
NO_COLOR=1 gh api graphql -f query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes {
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

For each thread, extract:
- **Agent prompt** from `<details><summary>🤖 Prompt for AI Agents</summary>` section
- **Severity** from header pattern `_([^_]+)_ \| _([^_]+)_`
- **File path** and **line numbers**
- **Description** (fallback if no agent prompt)

### 1.3 Fetch Copilot Reviews

Same GraphQL query, filter threads where:
- `isResolved == false`
- Author is `copilot` or `github-copilot[bot]`

For each thread, extract:
- **Suggestion** (look for code blocks with suggested changes)
- **Description** of the issue
- **File path** and **line numbers**

### 1.4 Fetch CodeQL / GitHub Code Quality Reviews

Same GraphQL query, filter threads where:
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

Same GraphQL query, filter threads where:
- `isResolved == false`
- Author is NOT any bot (not coderabbitai, copilot, github-actions, github-code-scanning, etc.)

For each thread, extract:
- **Reviewer name**
- **Comment body**
- **File path** and **line numbers**
- **Whether it's a suggestion** (look for GitHub suggestion blocks)

### 1.5 Fetch Failed PR Checks

```bash
gh pr checks $PR_NUM --json name,state,description,detailsUrl --jq '.[] | select(.state == "FAILURE" or .state == "ERROR")'
```

For each failed check, extract:
- **Check name** (e.g., `Build`, `Lint`, `Type Check`, `Tests`)
- **Failure description** from the check output
- **Details URL** for the full log

Then fetch the actual failure logs:

```bash
# Get the run ID from the check details URL, then fetch logs
gh run view <RUN_ID> --log-failed 2>/dev/null | tail -100
```

Categorize failures:
- **Build errors** (compilation, type errors, missing imports) → 🔴 CRITICAL
- **Test failures** (failing assertions, timeouts) → 🔴 CRITICAL
- **Lint/format violations** (ESLint, SwiftFormat, Prettier) → 🟡 MEDIUM
- **Other check failures** → 🟠 HIGH

### 1.6 Fetch Failed Deploys

Check for Vercel or other deploy failures:

```bash
# GitHub deployment statuses
gh api repos/{owner}/{repo}/pulls/$PR_NUM/commits \
  --jq '.[0].sha' | xargs -I{} \
  gh api repos/{owner}/{repo}/deployments?sha={} \
  --jq '.[] | select(.environment == "Preview") | .id' | head -1 | xargs -I{} \
  gh api repos/{owner}/{repo}/deployments/{}/statuses \
  --jq '.[0] | select(.state == "failure" or .state == "error") | {state, description, log_url}'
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
| 4 | CodeRabbit | 🔴 CRITICAL | Auth check inverted | src/auth.ts:42 |
| 5 | Copilot | 🟠 HIGH | Missing null check | src/api/handler.ts:89 |
| 6 | CodeQL | 🟠 HIGH | js/prototype-pollution | src/utils.ts:55 |
| 7 | Human (@alice) | 🟠 HIGH | Race condition in cache | src/cache.ts:15 |
| 8 | CI: Lint | 🟡 MEDIUM | ESLint: no-unused-vars | src/utils.ts:3 |
| 9 | CodeRabbit | 🟡 MEDIUM | Unused import | src/utils.ts:3 |
| 10 | Copilot | 🟢 LOW | Naming convention | src/types.ts:12 |
```

Severity mapping:
- Deploy failures: always 🔴 CRITICAL (blocks preview/merge)
- CI build/test failures: 🔴 CRITICAL (blocks merge)
- CI lint/format: 🟡 MEDIUM
- CodeRabbit: use their severity header (🔴 Critical/High → CRITICAL, 🟠 Medium → HIGH, etc.)
- Copilot: treat suggested changes as HIGH, informational as MEDIUM
- Human: treat requested changes as HIGH, comments as MEDIUM, suggestions as LOW

**Deduplication**: If a CI failure and a review comment point to the same file:line, merge them into one issue and note both sources.

### 1.8 Record in Thinking-Graph

Use the `think` tool to record a `thought` node:
- Content: the full unified issue list
- Metadata: PR number, branch, source counts

### 1.9 Present and Confirm

Show the unified table to the user. Ask:

> Found **N** unresolved issues (V check/deploy failures, W CodeQL, X CodeRabbit, Y Copilot, Z human).
>
> 1. **Fix all** — diagnose and fix every issue using subagent-driven-development
> 2. **Fix critical/high only** — skip medium and low severity
> 3. **Review each** — approve/skip per issue
> 4. **Cancel**

## Phase 2: Diagnose and Fix

### 2.1 Create Implementation Plan

For each issue to fix, create a task:

```
Task N: Fix "[issue title]" in [file:line]
  Source: [Deploy|CI|CodeQL|CodeRabbit|Copilot|Human(@name)]
  Diagnosis: [from systematic-debugging — root cause, not symptom]
  Fix: [error message if CI/deploy, rule fix if CodeQL, agent prompt if CodeRabbit, suggestion if Copilot, description if human]
  Test: [how to verify the fix]
```

### 2.2 Root-Cause Each Issue

Before fixing, apply systematic-debugging principles to each issue:

1. **Reproduce**: Read the file and understand the surrounding code
2. **Hypothesize**: What is the root cause? (Not just the symptom the reviewer flagged)
3. **Verify**: Does the root cause explain the issue completely?
4. **Related**: Are there other instances of the same pattern elsewhere?

If the root cause reveals the issue is a symptom of a deeper problem, expand the fix scope. Record the diagnosis as a `decision` node in thinking-graph.

### 2.3 Dispatch Fixes via Subagent-Driven-Development

Use `/subagent-driven-development` workflow:

For each task (in severity order, CRITICAL first):

1. **Dispatch implementer subagent** with:
   - The specific issue details (file, line, description)
   - The root-cause diagnosis from 2.2
   - The fix instruction (agent prompt / suggestion / description)
   - Context: related code, imports, types

2. **Implementer applies the fix** following the agent prompt literally (for CodeRabbit) or the suggestion (for Copilot) or the review comment (for humans)

3. **Spec review**: Verify the fix addresses exactly what the reviewer asked for — no over-engineering, no under-fixing

4. **Code quality review**: Standard quality gates

5. **Mark task complete**, move to next issue

### 2.4 Handle Related Issues

If multiple issues touch the same file or same pattern:
- Group them into a single task to avoid conflicting edits
- Apply all fixes in one pass
- Note the grouping in the implementation plan

### 2.5 Run Build/Test

After all fixes applied:

```bash
# Detect project type and run appropriate checks
# TypeScript: npm test / npx tsc --noEmit
# Swift: tuist build / swift build
# Python: pytest
# Go: go test ./...
```

If tests fail, apply systematic-debugging to the failure before continuing.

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
| 4 | CodeRabbit | Auth check inverted | ✅ Fixed |
| 5 | Copilot | Missing null check | ✅ Fixed |
| 6 | @alice | Race condition in cache | ✅ Fixed |
| 7 | CI: Lint | Unused var in utils | ⏭️ Deferred → LIN-XXX |

**Commit:** `<sha>`
**Branch:** `<branch>`

Root-cause diagnoses and fix reasoning recorded in thinking-graph.
EOF
)"
```

### 3.4 Resolve Threads

For each fixed issue, resolve the review thread:

```bash
# Get thread IDs from the GraphQL response and resolve them
NO_COLOR=1 gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}'  -f threadId="$THREAD_ID"
```

### 3.5 Create Linear Issues for Deferred Items

If any issue was **not fixed** (user chose to skip, out of scope, requires broader refactor, or too risky to change in this PR), create a Linear issue for each:

```bash
linear issue create \
  --title "PR #$PR_NUM: [issue summary]" \
  --description "$(cat <<'EOF'
## Context
From PR #$PR_NUM review — this issue was identified but deferred.

**Source:** [CodeRabbit|Copilot|Human(@name)|CI|Deploy]
**File:** `path/to/file.ts:42`
**Original comment:** [paste the review comment or error message]

## Why Deferred
[Reason: out of scope / requires broader refactor / needs discussion / too risky for this PR]

## Root-Cause Diagnosis
[From Phase 2.2 analysis — what the actual problem is]

## Suggested Fix
[From the reviewer's suggestion or the agent's diagnosis]
EOF
)" \
  --label "tech-debt"
```

If `linear` CLI is not available, use the Linear MCP `save_issue` tool instead.

**Every deferred item MUST get a Linear issue.** No silent skips — if it was flagged, it either gets fixed now or tracked for later.

Record the Linear issue ID in the PR summary comment (the `⏭️ Deferred → LIN-XXX` column).

### 3.6 Record Learnings

Use `learn` tool to persist any patterns found:
- If multiple issues had the same root cause → record as `pattern`
- If a fix revealed a systemic issue → record as `tech_debt`
- If a reviewer's feedback taught something new → record as `insight`
