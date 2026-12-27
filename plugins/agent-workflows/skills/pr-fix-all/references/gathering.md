# Gathering Review Feedback, Coverage Gaps, Checks and Deploys

### 1.2 Fetch Bot Reviews

**Preferred: `agent-reviews`** — one call covers every review bot on the PR. `GH_REPO` names the PR's repository
(`<owner>/<repo>` from its `url`); without it the tool fails in a clone that has remotes for two GitHub repositories:

```bash
GH_REPO=$OWNER_REPO npx agent-reviews@1 --pr $PR_NUM --bots-only --unresolved --expanded --json
```

**Discover which bots actually reviewed** rather than assuming a fixed roster — repos differ, and Sentry Seer / Copilot are examples here, not a fixed set:

```bash
GH_REPO=$OWNER_REPO npx agent-reviews@1 --pr $PR_NUM --bots-only --unresolved --json \
  | jq -r '[.[].user] | unique[]'
```

For each unresolved comment, extract:
- **Machine-readable fix instruction**, if the bot emits one (some bots append an explicit "prompt for AI agents" / suggested-patch block) — prefer it over the prose description
- **Severity**, if the bot labels one in the comment header; otherwise infer per the mapping in § 1.7
- **File path** and **line numbers**
- **Description** (fallback when there's no structured instruction)
- **Comment ID** (numeric, for reply+resolve in Phase 3.3)

Copilot's comments come back in this same result set — § 1.3 covers reading its suggestion blocks. Do not count them twice in the unified list.

**Fallback: Raw GraphQL** (if `agent-reviews` is unavailable or fails):

> **Important**: Always prefix `gh` calls that emit JSON with `NO_COLOR=1 CLICOLOR_FORCE=0`. Both are
> required — a shell exporting `CLICOLOR_FORCE=1` overrides `NO_COLOR` and `gh` embeds ANSI escapes in
> the JSON, causing parse errors. The failure is shape-dependent (scalar output looks clean, object and
> array output does not), so a quick scalar check will wrongly suggest the environment is fine. See
> `references/gh-json-output.md`.

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api graphql -f query='
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes {
          id
          isResolved
          comments(first: 10) {
            nodes {
              author { __typename login }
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
- The first comment's `author.__typename` is `Bot`

Do not match on a `[bot]` suffix here: GraphQL returns bot logins without it (`seer-by-sentry`, `copilot-pull-request-reviewer`), so that filter finds nothing. Only REST keeps the suffix.

### 1.3 Fetch Copilot Reviews

Filter Copilot out of the § 1.2 result set — its comments carry GitHub suggestion blocks that apply directly:

```bash
GH_REPO=$OWNER_REPO npx agent-reviews@1 --pr $PR_NUM --bots-only --unresolved --json \
  | jq '[.[] | select(.user | test("copilot"; "i"))]'
```

For each comment, extract:
- **Suggestion** (look for code blocks with suggested changes)
- **Description** of the issue
- **File path** and **line numbers**
- **Comment ID** (numeric, for reply+resolve in Phase 3.3)

**Fallback** (if `agent-reviews` unavailable): use the same GraphQL query from 1.2, filter by author login `copilot-pull-request-reviewer`.

### 1.4 Fetch CodeQL / GitHub Code Quality Reviews

Same GraphQL query from 1.2, filter threads where:
- `isResolved == false`
- Author login is `github-advanced-security` or `github-code-scanning` (GraphQL drops the `[bot]` suffix)

Also fetch code scanning alerts directly. Use the PR's ref, not its branch name: a fork's branch can have the name of a branch in this repository.

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh api "repos/{owner}/{repo}/code-scanning/alerts?ref=refs/pull/$PR_NUM/merge" \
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
GH_REPO=$OWNER_REPO npx agent-reviews@1 --pr $PR_NUM --humans-only --unresolved --json
```

For each comment, extract:
- **Reviewer name** (`user` field)
- **Comment body**
- **File path** and **line numbers**
- **Whether it's a suggestion** (look for GitHub suggestion blocks)
- **Comment ID** (numeric, for reply+resolve in Phase 3.3)

**Fallback** (if `agent-reviews` unavailable): use the same GraphQL query from 1.2, filter by first comments whose `author.__typename` is not `Bot`.

### 1.4.2 Coverage Gap Analysis

**Only run if** the repo enforces a coverage threshold in CI and that check is failing — a check whose name or log mentions coverage (`jest --coverage`, `pytest --cov`, `cargo llvm-cov`, `go tool cover`, `xcodebuild ... -enableCodeCoverage`), or a threshold configured in the repo. This section reads the failing-check list produced by **§ 1.5 "Fetch Failed PR Checks"** below — note that is the numbered subsection, not the later `Phase 1.5: Update Branch and Resolve Conflicts`. Because § 1.5 comes after this one in the document, run it first, then return here.

```bash
# Common threshold config locations — presence means the repo gates on coverage.
# --include patterns (not bare globs): an unmatched bare glob makes zsh abort the whole
# command before grep ever runs, and 2>/dev/null cannot suppress a shell-level failure.
grep -rls "coverageThreshold\|fail_under\|--cov-fail-under\|minimum_coverage\|coverage_threshold" \
  --include='jest.config.*' --include='vitest.config.*' --include='package.json' \
  --include='pyproject.toml' --include='setup.cfg' --include='.coveragerc' \
  --include='*.yml' --include='*.yaml' . 2>/dev/null
```

If no coverage gate is configured and no coverage check is failing, skip this section.

**Read the actual numbers out of the failing check's log** — the threshold, the current percentage, and the per-file uncovered lines. Do not infer them:

```bash
# `link` is .../actions/runs/<RUN_ID>/job/<JOB_ID> — take the RUN id, not the trailing
# path segment (that's the job id, which `gh run view` rejects with a 404).
COV_RUN_ID=$(NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks $PR_NUM --json name,link,bucket \
  --jq '[.[] | select(.bucket == "fail") | select(.name | test("cov"; "i"))][0].link // ""' \
  | grep -oE 'runs/[0-9]+' | cut -d/ -f2)

[ -n "$COV_RUN_ID" ] && gh run view "$COV_RUN_ID" --log-failed | tail -200
```

If the CI log truncates the per-file detail, re-run the coverage tool locally to get uncovered line ranges:

```bash
# TypeScript: npx jest --coverage --coverageReporters=text
# Python:     pytest --cov=<module> --cov-report=term-missing
# Go:         go test ./... -coverprofile=coverage.out && go tool cover -func=coverage.out
# Rust:       cargo llvm-cov --summary-only
```

**Calculate the gap:**

```
gap_pct = threshold - actual
# e.g. threshold=85, actual=72.3 → gap=12.7 percentage points
```

**Build a Coverage Plan** — a structured list of test-writing tasks, one per file:

```
Coverage Plan for PR #123 — gap: 12.7pp (need 85%, have 72.3%)

File                        | Uncovered new lines        | Est. tests needed
src/api/handler.ts          | 45-52, 67, 89-93           | 3
src/services/processor.ts   | 112-134                    | 2
src/utils/parser.ts         | 18, 34-38                  | 2
```

Scope the plan to lines the PR actually touched — intersect the uncovered ranges with `git diff "$BASE_SHA...HEAD" --unified=0` in the worktree so pre-existing untested code isn't dragged in.

Add a single entry in the unified issue list representing the coverage gate:

```
| N | CI: Coverage | 🔴 CRITICAL | Coverage gate failing: 72.3% covered (need 85%) | — |
```

This Coverage Plan entry is handled in Phase 2.7.

### 1.5 Fetch Failed PR Checks

```bash
NO_COLOR=1 CLICOLOR_FORCE=0 gh pr checks $PR_NUM --json name,state,bucket,description,link --jq '.[] | select(.bucket == "fail")'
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
# GitHub deployment statuses — export BOTH so every gh api call in this block suppresses ANSI.
# CLICOLOR_FORCE=1 (exported by some shells) overrides NO_COLOR on its own.
export NO_COLOR=1 CLICOLOR_FORCE=0

# Head SHA. Do NOT use `pulls/<n>/commits --jq '.[0].sha'` — that endpoint returns commits
# oldest-first, so .[0] is the PR's FIRST commit and the deployment lookup would target a stale
# commit. headRefOid carries no ordering assumption at all.
COMMIT_SHA=$(gh pr view $PR_NUM --json headRefOid --jq '.headRefOid')
DEPLOY_ID=$(gh api "repos/{owner}/{repo}/deployments?sha=$COMMIT_SHA" \
  --jq '.[] | select(.environment == "Preview") | .id' | head -1)

if [ -n "$DEPLOY_ID" ]; then
  gh api "repos/{owner}/{repo}/deployments/$DEPLOY_ID/statuses" \
    --jq '.[0] | select(.state == "failure" or .state == "error") | {state, description, log_url, environment_url}'
fi
```

For a Vercel deployment, get the full build log with the Vercel CLI if it is installed and signed in:
`vercel inspect <deployment url> --logs`. Otherwise open `log_url`, or ask the user for the log.

For each failed deploy, extract:
- **Deploy environment** (Preview, Production)
- **Error message** from build logs
- **Root file/line** if parseable from the error output (e.g., `Error: src/page.tsx(42,5)`)

Deploy failures are always 🔴 CRITICAL — they block preview and merge.
