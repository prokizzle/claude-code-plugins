---
name: pr-fix-all
description: Use when a PR has unresolved review comments from CodeRabbit, GitHub Copilot, or human reviewers — gathers all feedback, diagnoses root causes, and fixes everything using subagent-driven-development
---

# PR Fix All

Gather every unresolved review comment on the current PR (CodeRabbit, Copilot, human reviewers), diagnose root causes, and systematically fix them all.

## Prerequisites

- `gh` CLI authenticated (`gh auth status`)
- Current branch has an open PR
- At least one review with unresolved comments

## Phase 1: Gather All Review Feedback

### 1.1 Find the PR

```bash
PR_NUM=$(gh pr list --head "$(git branch --show-current)" --state open --json number --jq '.[0].number')
```

If no PR found, ask user to create one first.

### 1.2 Fetch CodeRabbit Reviews

Use the CodeRabbit autofix skill's thread-fetching approach:

```bash
gh api graphql -f query='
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

### 1.4 Fetch Human Reviews

Same GraphQL query, filter threads where:
- `isResolved == false`
- Author is NOT any bot (not coderabbitai, copilot, github-actions, etc.)

For each thread, extract:
- **Reviewer name**
- **Comment body**
- **File path** and **line numbers**
- **Whether it's a suggestion** (look for GitHub suggestion blocks)

### 1.5 Build Unified Issue List

Combine all sources into a single list, sorted by severity:

```
PR #123 — Unresolved Review Issues

| # | Source | Severity | Issue | File:Line |
|---|--------|----------|-------|-----------|
| 1 | CodeRabbit | 🔴 CRITICAL | Auth check inverted | src/auth.ts:42 |
| 2 | Copilot | 🟠 HIGH | Missing null check | src/api/handler.ts:89 |
| 3 | Human (@alice) | 🟠 HIGH | Race condition in cache | src/cache.ts:15 |
| 4 | CodeRabbit | 🟡 MEDIUM | Unused import | src/utils.ts:3 |
| 5 | Copilot | 🟢 LOW | Naming convention | src/types.ts:12 |
```

Severity mapping:
- CodeRabbit: use their severity header (🔴 Critical/High → CRITICAL, 🟠 Medium → HIGH, etc.)
- Copilot: treat suggested changes as HIGH, informational as MEDIUM
- Human: treat requested changes as HIGH, comments as MEDIUM, suggestions as LOW

### 1.6 Record in Thinking-Graph

Use the `think` tool to record a `thought` node:
- Content: the full unified issue list
- Metadata: PR number, branch, source counts

### 1.7 Present and Confirm

Show the unified table to the user. Ask:

> Found **N** unresolved issues (X CodeRabbit, Y Copilot, Z human).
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
  Source: [CodeRabbit|Copilot|Human(@name)]
  Diagnosis: [from systematic-debugging — root cause, not symptom]
  Fix: [agent prompt if CodeRabbit, suggestion if Copilot, description if human]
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
git commit -m "fix: resolve PR review comments (CodeRabbit, Copilot, human)"
```

### 3.2 Push

Ask user: "Push changes?" If yes: `git push`

### 3.3 Post Summary Comment

```bash
gh pr comment $PR_NUM --body "$(cat <<'EOF'
## Review Issues Fixed

Resolved **N** review comments across **M** files.

| # | Source | Issue | Status |
|---|--------|-------|--------|
| 1 | CodeRabbit | Auth check inverted | ✅ Fixed |
| 2 | Copilot | Missing null check | ✅ Fixed |
| 3 | @alice | Race condition in cache | ✅ Fixed |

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
gh api graphql -f query='
mutation($threadId: ID!) {
  resolveReviewThread(input: {threadId: $threadId}) {
    thread { isResolved }
  }
}'  -f threadId="$THREAD_ID"
```

### 3.5 Record Learnings

Use `learn` tool to persist any patterns found:
- If multiple issues had the same root cause → record as `pattern`
- If a fix revealed a systemic issue → record as `tech_debt`
- If a reviewer's feedback taught something new → record as `insight`
