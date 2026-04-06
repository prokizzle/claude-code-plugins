# Anti-AI Quality Makeover Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deepen all premium plugin audits with comprehensive agentic coding antipattern detection, three-layer signal integration (native + vibe-check-mcp + Factory Droids), thinking-graph orchestration, and aggressive auto-fix behavior.

**Architecture:** The reasoning skill in premium-core becomes a router dispatching to sub-commands via reference docs. A new shared detection rules base in `premium-core/references/shared/` defines 11 universal coding antipattern categories. Each platform plugin's `detection-rules.md` and `audit.md` are expanded with platform overlay categories (12-15) referencing the shared base. Factory Droids and vibe-check-mcp integrate as optional signal layers with graceful degradation.

**Tech Stack:** Claude Code plugin skills (SKILL.md + references), thinking-graph MCP, vibe-check-mcp (optional), Factory Droids CLI (optional), marketing-skills plugin (for CRO playbook delegation)

**Spec:** `docs/superpowers/specs/2026-04-05-anti-ai-makeover-design.md`

---

## File Map

### New Files

| File | Responsibility |
|---|---|
| `plugins/premium-core/references/shared/anti-ai-detection-rules.md` | Universal antipattern taxonomy — categories 1-11 with detection methods and auto-fix behavior |
| `plugins/premium-core/references/shared/factory-integration.md` | Factory Droids `droid exec` prompts per category, output parsing, signal merging |
| `plugins/premium-core/references/shared/vibe-check-integration.md` | vibe-check-mcp query patterns, signal interpretation, merging |
| `plugins/premium-core/references/makeover.md` | Makeover orchestration flow — detect/classify/fix/verify/learn/report |
| `plugins/premium-core/references/reasoning-standalone.md` | Current reasoning SKILL.md content (moved here) |

### Modified Files

| File | Change |
|---|---|
| `plugins/premium-core/skills/reasoning/SKILL.md` | Rewrite as router: standalone + makeover + diagnose + decide sub-commands |
| `plugins/premium-core/.claude-plugin/plugin.json` | Add vibe-check-mcp to mcpServers (optional) |
| `plugins/premium-core/references/audit-checklist.md` | Add categories 1-9 as pass/fail rows |
| `plugins/premium-core/references/audit.md` | Reference shared detection rules, add signal source sections |
| `plugins/premium-ios/references/detection-rules.md` | Add iOS overlay categories 12-15, reference shared base |
| `plugins/premium-ios/references/audit.md` | Add makeover integration, expand Generic Native AI UI Audit |
| `plugins/premium-android/references/detection-rules.md` | Add Android overlay categories 12-15, reference shared base |
| `plugins/premium-android/references/audit.md` | Add makeover integration, expand Native Restraint Audit |
| `plugins/premium-web/references/nextjs/detection-rules.md` | Add web overlay categories 12-15, reference shared base |
| `plugins/premium-web/references/astro/detection-rules.md` | Add web overlay categories 12-15, reference shared base |
| `plugins/premium-web/references/react-router/detection-rules.md` | Add web overlay categories 12-15, reference shared base |

---

## Task 1: Create Shared Anti-AI Detection Rules Base

**Files:**
- Create: `plugins/premium-core/references/shared/anti-ai-detection-rules.md`

This is the core artifact — the universal taxonomy referenced by every platform.

- [ ] **Step 1: Create the shared references directory**

```bash
mkdir -p plugins/premium-core/references/shared
```

- [ ] **Step 2: Write the universal detection rules**

Create `plugins/premium-core/references/shared/anti-ai-detection-rules.md` with this content:

```markdown
# Universal Anti-AI Detection Rules

Every premium audit references this shared base. Platform-specific overlays extend these rules with framework-specific patterns.

## Philosophy

Premium means indistinguishable from experienced human craft. These rules detect the systematic antipatterns AI coding agents produce in 80-100% of generated code (source: OX Security, 300+ repos analyzed). Every finding is auto-fixed unless it changes user-facing behavior AND no installed skill has a recommendation.

## Category 1: Code Structure

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| One-time utility functions | Functions called exactly once across codebase | high |
| Premature abstraction | `Base<T>`, `Abstract*`, `*Factory` with single implementation | high |
| God classes | Classes >500 LOC or >10 public methods | high |
| Wrapper classes for single use | Class wrapping another class adding no behavior | medium |
| Builder pattern for simple objects | Builder with <4 settable fields | medium |
| Over-parameterized helpers | Functions with >5 parameters | medium |

### Auto-Fix

- Inline single-use abstractions: delete the abstraction, move logic to call site
- Flatten unnecessary inheritance: replace `Base<T>` → concrete type
- Split God classes: extract by responsibility into focused files
- Remove builders: replace with direct construction or factory method
- Remove wrappers: use the wrapped type directly

### Detection Commands

```bash
# Find single-use functions (cross-reference definition vs call sites)
# Find classes >500 lines
wc -l **/*.swift **/*.kt **/*.ts **/*.tsx | sort -rn | head -20
# Find Abstract*/Base* with single subclass
grep -rn "class Base\|class Abstract\|protocol.*: class" --include="*.swift"
grep -rn "abstract class\|open class" --include="*.kt"
```

## Category 2: Error Handling

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Empty catch blocks | `catch {` followed by `}` or only whitespace/comment | critical |
| Silent `try?` | `try?` without logging or fallback explanation | high |
| Catch-all exceptions | `catch(Exception)`, `catch(Error)`, `catch(_)` | high |
| Inappropriate fallbacks | `catch { return nil }`, `catch { return [] }`, `catch { return "" }` | high |
| Try-catch on infallible code | try-catch wrapping code that cannot throw | medium |

### Auto-Fix

- Empty catch: add typed error handling with logging and appropriate recovery
- Silent `try?`: replace with `do/try/catch` with specific error handling
- Catch-all: replace with specific error types relevant to the operation
- Inappropriate fallbacks: propagate error or handle with domain-appropriate recovery
- Infallible try-catch: remove the try-catch wrapper entirely

### Detection Commands

```bash
# Empty catch blocks (Swift)
grep -n "catch {" --include="*.swift" -A1 | grep -B1 "^[[:space:]]*}"
# Silent try? (Swift)
grep -n "try?" --include="*.swift"
# Catch-all (Kotlin)
grep -n "catch (e: Exception)" --include="*.kt"
# Catch-all (TypeScript)
grep -n "catch (e)" --include="*.ts" --include="*.tsx"
```

## Category 3: Architecture

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Cargo-cult factory | Factory class instantiating a single type | high |
| Unnecessary singleton | Singleton for stateless service | high |
| 1:1 interface-implementation | Protocol/interface with exactly one conforming type (not for testing) | medium |
| Redundant layers | Repository → Service → Controller → DTO → Mapper for ≤5 endpoints | high |
| Project style mismatch | Using manual init when project uses DI (@Injected/Hilt/@inject) | high |
| Stale patterns | @StateObject in iOS 26 project, ObservableObject when @Observable available | high |

### Auto-Fix

- Remove factory: replace with direct construction or DI registration
- Remove singleton: register in DI container, inject where needed
- Inline 1:1 interface: merge protocol into the concrete type (keep if used for test mocking)
- Flatten layers: remove unnecessary indirection, connect caller to implementation directly
- Align with project style: use the DI/architecture pattern the project already uses
- Modernize stale patterns: migrate to current framework idioms

### Detection Commands

```bash
# Find protocols/interfaces with single conformer
grep -rn "protocol " --include="*.swift" | while read line; do
  name=$(echo "$line" | sed 's/.*protocol \([^ :]*\).*/\1/')
  count=$(grep -rn ": $name" --include="*.swift" | wc -l)
  [ "$count" -eq 1 ] && echo "Single conformer: $name"
done
# Find Singleton pattern
grep -rn "static let shared\|static var shared\|companion object" --include="*.swift" --include="*.kt"
# Stale patterns (iOS)
grep -rn "@StateObject\|ObservableObject\|@EnvironmentObject\|@Published" --include="*.swift"
```

## Category 4: Testing

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Coverage theater | Test file with >10 test functions but <5 distinct assertions | high |
| Implementation-coupled tests | Tests referencing private methods or internal state | high |
| Mock-everything | Test file importing >3 mock types | medium |
| Happy-path-only | Test file with zero tests containing "error", "fail", "invalid", "nil", "null", "empty" | high |
| Snapshot overuse | Snapshot test files >500 lines or >20 snapshots | medium |
| Tests that always pass | Tests with no assertions or only `XCTAssertTrue(true)` / `expect(true).toBe(true)` | critical |

### Auto-Fix

- Coverage theater: rewrite tests to assert behavior and outcomes, not line coverage
- Implementation-coupled: rewrite to test public API and observable behavior only
- Mock-everything: identify which mocks hide real bugs, replace with fakes or integration tests
- Happy-path-only: add error path, boundary, and edge case tests
- Snapshot overuse: replace with targeted assertion tests for critical UI elements
- Always-pass: rewrite with meaningful assertions or delete

### Detection Commands

```bash
# Tests with no assertions (Swift Testing)
grep -rn "@Test" --include="*.swift" -A20 | grep -B20 "^}" | grep -L "#expect\|#require"
# Tests with no assertions (XCTest)
grep -rn "func test" --include="*.swift" -A20 | grep -L "XCTAssert\|XCTFail"
# Tests with no assertions (TypeScript)
grep -rn "it(" --include="*.test.ts" --include="*.spec.ts" -A20 | grep -L "expect("
# Happy-path-only detection
grep -rL "error\|fail\|invalid\|nil\|null\|empty\|throw\|reject" tests/ --include="*.swift" --include="*.kt" --include="*.ts"
```

## Category 5: Security

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Hardcoded credentials | API keys, passwords, tokens, secrets in source | critical |
| SQL injection | String interpolation/concatenation in query strings | critical |
| Insecure defaults | Missing CSRF, permissive CORS `*`, no rate limiting | high |
| Deprecated crypto | MD5, SHA1 for security purposes, ECB mode | high |
| Sensitive data in logs | Logging passwords, tokens, PII | high |
| Insecure storage | Secrets in UserDefaults/SharedPreferences/localStorage | high |

### Auto-Fix

- Hardcoded credentials: move to environment variable, Keychain (iOS), EncryptedSharedPreferences (Android), or `.env` (web)
- SQL injection: replace with parameterized queries
- Insecure defaults: enable security headers, restrict CORS, add rate limiting
- Deprecated crypto: upgrade to SHA256+, AES-GCM
- Sensitive logging: redact or remove
- Insecure storage: move to platform secure storage

### Detection Commands

```bash
# Hardcoded secrets
grep -rn "api_key\|apiKey\|API_KEY\|password\|secret\|token" --include="*.swift" --include="*.kt" --include="*.ts" --include="*.tsx" | grep -v "test\|mock\|example\|env\.\|process\.env\|Config\."
# SQL injection
grep -rn "SELECT.*\\\(" --include="*.swift" --include="*.kt" --include="*.ts"
# Insecure storage (iOS)
grep -rn "UserDefaults.*password\|UserDefaults.*token\|UserDefaults.*secret" --include="*.swift"
# Insecure storage (Android)
grep -rn "SharedPreferences.*password\|SharedPreferences.*token" --include="*.kt"
```

## Category 6: Performance

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| N+1 queries | Database/API call inside a loop body | critical |
| O(n²) hiding | Nested iteration over same or related collections | high |
| String concat in loops | `+=` on strings inside loops | medium |
| Unnecessary copies | Creating new collections when in-place operation is appropriate | medium |
| Blocking in async | Sync I/O or `Thread.sleep`/`usleep` in async context | high |
| Unbounded queries | Database queries with no LIMIT | medium |

### Auto-Fix

- N+1: batch into single query with IN clause or join
- O(n²): restructure with dictionary/set lookup or single-pass algorithm
- String concat: use StringBuilder (Kotlin), array join (Swift/TS), or string interpolation
- Unnecessary copies: use in-place operations where mutation is the project pattern
- Blocking in async: move to async API or dispatch to background
- Unbounded queries: add appropriate LIMIT and pagination

### Detection Commands

```bash
# Database call in loop (Swift)
grep -n "for.*in\|while " --include="*.swift" -A10 | grep "fetch\|execute\|query\|find"
# Database call in loop (Kotlin)
grep -n "for.*in\|while(" --include="*.kt" -A10 | grep "dao\.\|repository\.\|query("
# String concat in loop
grep -n "+=" --include="*.swift" --include="*.kt" --include="*.ts" -B5 | grep -A5 "for\|while"
# Blocking in async (Swift)
grep -n "Thread.sleep\|usleep" --include="*.swift"
```

## Category 7: Naming

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Generic names | `handleClick`, `processData`, `handleChange`, `doWork`, `execute` | medium |
| Generic file names | `utils.ts`, `helpers.swift`, `Utils.kt`, `Common.swift` | medium |
| Manager/Handler/Service abuse | >3 classes with same suffix in a module | medium |
| Over-verbose names | Function names >40 characters | low |
| Single-letter vars outside loops | `let x = ...`, `val a = ...` not in `for i in` | low |

### Auto-Fix

- Generic names: rename to domain-specific. `handleClick` on checkout → `submitOrder`. `processData` in auth → `validateCredentials`
- Generic file names: rename to describe actual content. `utils.ts` → `dateFormatting.ts`
- Suffix abuse: rename to describe behavior. `UserManager` that only fetches → `UserRepository`
- Over-verbose: shorten while preserving meaning
- Single-letter vars: expand to descriptive name

### Detection Commands

```bash
# Generic function names
grep -rn "func handle\|func process\|func do\|func execute\|func manage" --include="*.swift"
grep -rn "fun handle\|fun process\|fun do\|fun execute\|fun manage" --include="*.kt"
grep -rn "function handle\|function process\|const handle\|const process" --include="*.ts" --include="*.tsx"
# Generic file names
find . -name "utils.*" -o -name "helpers.*" -o -name "Common.*" -o -name "Util.*" -o -name "misc.*"
# Manager/Handler/Service counts
grep -rn "class.*Manager\|class.*Handler\|class.*Service" --include="*.swift" --include="*.kt" --include="*.ts" | sed 's/.*class \([^ ]*\).*/\1/' | sed 's/.*\(Manager\|Handler\|Service\)/\1/' | sort | uniq -c | sort -rn
```

## Category 8: Comments

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Obvious/restating comments | Comment restates the next line of code | medium |
| AI disclaimer comments | `// This function handles...`, `// This method is responsible for...` | medium |
| Stale TODO markers | `// TODO: add error handling`, `// TODO: implement` with no linked issue | medium |
| Over-documentation | JSDoc/KDoc/Swift doc comment on every private method | low |
| AI conversation artifacts | `// Sure!`, `// Here's`, `// As requested`, `// I've added` | high |

### Auto-Fix

- Obvious/restating: remove entirely
- AI disclaimers: remove entirely
- Stale TODOs: either implement what the TODO says or remove the comment
- Over-documentation: remove doc comments on private/internal methods unless complex
- AI conversation artifacts: remove entirely

### Detection Commands

```bash
# AI disclaimer comments
grep -rn "// This function\|// This method\|// This class\|// This is\|// Here we\|// We need to" --include="*.swift" --include="*.kt" --include="*.ts" --include="*.tsx"
# AI conversation artifacts
grep -rn "// Sure\|// Here's\|// As requested\|// I've added\|// Let me\|// Certainly" --include="*.swift" --include="*.kt" --include="*.ts" --include="*.tsx"
# Stale TODOs
grep -rn "// TODO\|// FIXME\|// HACK\|// XXX" --include="*.swift" --include="*.kt" --include="*.ts" --include="*.tsx"
```

## Category 9: Dependencies

### Detects

| Pattern | Grep/Scan | Severity |
|---|---|---|
| Trivial packages | npm package with <20 LOC that could be inlined | medium |
| Unused imports | Import statement with no reference in file | medium |
| Version drift | Dependency pinned to version >1 year old | low |
| Data model mismatch | Accessing properties not in type definition or API schema | high |

### Auto-Fix

- Trivial packages: inline the logic, remove the dependency
- Unused imports: remove the import statement
- Version drift: update to current stable version
- Data model mismatch: fix access to match actual schema

### Detection Commands

```bash
# Unused imports (Swift)
# For each import, check if any symbol from that module is used
grep -rn "^import " --include="*.swift"
# Unused imports (TypeScript) — use the TS compiler
npx tsc --noEmit 2>&1 | grep "is declared but its value is never read"
# Package age (npm)
npm outdated --json 2>/dev/null
# Package age (Swift SPM)
cat Package.resolved | jq '.pins[].state.version'
```

## Category 10: Copy

Delegates entirely to the existing humanizer pipeline. See `/premium-core humanize` and the humanizer skill's 24 AI-ism categories. No changes needed — this category is already comprehensive.

## Category 11: External Signal Sources

### Factory Droids (when `droid` is on PATH)

See `shared/factory-integration.md` for full integration details.

Signals consumed: cyclomatic complexity, coverage quality analysis, lint/format violations, compile warnings, dependency graph issues, security scan results.

### vibe-check-mcp (when server is available)

See `shared/vibe-check-integration.md` for full integration details.

Signals consumed: architecture drift detection, complexity growth alerts, structural quality scoring.

### Signal Merging

When multiple sources detect the same issue, deduplicate by location (file:line). Keep the highest-severity classification. Tag each finding with its source for the report.
```

- [ ] **Step 3: Verify the file was created correctly**

```bash
wc -l plugins/premium-core/references/shared/anti-ai-detection-rules.md
# Expected: ~350-380 lines
```

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/references/shared/anti-ai-detection-rules.md
git commit -m "feat(premium-core): add universal anti-AI detection rules base

11-category antipattern taxonomy covering code structure, error handling,
architecture, testing, security, performance, naming, comments,
dependencies, copy, and external signal sources (Factory Droids,
vibe-check-mcp). Each category includes detection patterns, grep
commands, severity levels, and auto-fix behavior."
```

---

## Task 2: Create Factory Droids Integration Reference

**Files:**
- Create: `plugins/premium-core/references/shared/factory-integration.md`

- [ ] **Step 1: Write the Factory integration reference**

Create `plugins/premium-core/references/shared/factory-integration.md` with this content:

```markdown
# Factory Droids Integration

Optional signal layer. When `droid` CLI is available on PATH, the makeover invokes it for deep quality signals that complement native pattern detection.

## Availability Check

```bash
command -v droid >/dev/null 2>&1
```

If unavailable, log: "Factory Droids not detected — running native detection only. Install: curl -fsSL https://app.factory.ai/cli | sh"

## Audit Prompts

Run `droid exec --auto high` with category-specific prompts. Each prompt targets one detection category and requests structured JSON output.

### Code Structure Prompt

```
droid exec --auto high --format json "Analyze this codebase for code structure antipatterns:
1. Functions called exactly once (should be inlined)
2. Abstract base classes or protocols with a single implementation
3. Builder pattern used for objects with fewer than 4 fields
4. Classes exceeding 500 lines or 10 public methods
5. Wrapper classes that add no behavior over the wrapped type
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Error Handling Prompt

```
droid exec --auto high --format json "Analyze error handling quality:
1. Empty catch blocks
2. Catch-all exception handlers (catch Exception, catch Error)
3. Silent try? without logging
4. try-catch wrapping infallible operations
5. Error paths that return nil/null/empty without context
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Architecture Prompt

```
droid exec --auto high --format json "Analyze architecture for AI-generated antipatterns:
1. Factory classes instantiating a single type
2. Singletons for stateless services
3. Interfaces/protocols with exactly one implementation (not test mocks)
4. More than 3 layers of indirection for simple CRUD operations
5. Design patterns applied without clear justification
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Testing Quality Prompt

```
droid exec --auto high --format json "Analyze test quality beyond coverage percentage:
1. Test functions with no meaningful assertions
2. Tests that verify implementation details rather than behavior
3. Test files with >3 mock types imported
4. Test suites with no error/failure/edge case tests
5. Snapshot tests exceeding 500 lines
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Security Prompt

```
droid exec --auto high --format json "Scan for security antipatterns common in AI-generated code:
1. Hardcoded API keys, passwords, tokens, or secrets
2. String interpolation in SQL/database queries
3. Missing CSRF protection, permissive CORS origins
4. Deprecated cryptographic functions (MD5, SHA1, ECB)
5. Sensitive data logged or stored in insecure storage
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Performance Prompt

```
droid exec --auto high --format json "Analyze performance antipatterns:
1. Database or API calls inside loop bodies (N+1)
2. Nested iterations creating O(n^2) where O(n) is possible
3. String concatenation with += inside loops
4. Synchronous blocking operations in async contexts
5. Database queries without LIMIT clauses
Return JSON: [{file, line, pattern, severity, suggestion}]"
```

### Complexity & Coverage Prompt

```
droid exec --auto high --format json "Provide codebase quality metrics:
1. Cyclomatic complexity per function (flag >10)
2. Test coverage percentage AND assertion density
3. Dependency count vs actively used dependencies
4. Compile warnings count and categories
5. Lint violation count and categories
Return JSON: {complexity: [{function, score}], coverage: {percent, assertionDensity}, deps: {total, used, unused}, warnings: int, lintViolations: int}"
```

## Output Parsing

Factory returns JSON arrays. Each finding is normalized to:

```json
{
  "source": "factory",
  "category": "code-structure",
  "file": "Sources/Auth/AuthManager.swift",
  "line": 47,
  "pattern": "single-use-abstraction",
  "severity": "high",
  "description": "AuthServiceProtocol has exactly one conformer (AuthManager)",
  "suggestion": "Inline protocol into AuthManager"
}
```

## Deduplication

When Factory and native detection find the same issue (same file + same line range + same category), keep the Factory finding if it has more detail, otherwise keep native. Tag as `source: "factory+native"` to indicate independent confirmation.

## Custom Droid Definitions

For users who run `premium-core setup`, scaffold `.factory/droids/anti-ai-auditor.yaml`:

```yaml
name: anti-ai-auditor
model: auto
description: Detects and fixes AI-generated code antipatterns using premium plugin detection rules
tools:
  - read
  - write
  - terminal
prompt: |
  You are an anti-AI code quality auditor. Your job is to detect patterns
  that reveal code was generated by an AI agent and fix them to match
  human-crafted quality. Reference the detection rules at
  plugins/premium-core/references/shared/anti-ai-detection-rules.md
```
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/shared/factory-integration.md
git commit -m "feat(premium-core): add Factory Droids integration reference

Category-specific droid exec prompts, JSON output parsing, deduplication
logic, and custom Droid definition scaffolding for anti-AI auditor."
```

---

## Task 3: Create vibe-check-mcp Integration Reference

**Files:**
- Create: `plugins/premium-core/references/shared/vibe-check-integration.md`

- [ ] **Step 1: Write the vibe-check integration reference**

Create `plugins/premium-core/references/shared/vibe-check-integration.md` with this content:

```markdown
# vibe-check-mcp Integration

Optional signal layer. When the vibe-check MCP server is available, the makeover queries it for architecture drift, complexity growth, and structural quality signals.

## Availability Check

The vibe-check-mcp server is declared in `plugin.json` as an optional MCP server. If the server fails to connect at runtime, gracefully degrade: log "vibe-check-mcp not available — running without architecture drift signals."

## Installation

Two options:

1. **npm (simpler):** `npx @pv-bhat/vibe-check-mcp` — runs as stdio MCP server
2. **GitHub (more features):** Clone `kesslerio/vibe-check-mcp`, `npm install && npm run build`, configure as HTTP MCP server

## Signals Consumed

### Architecture Drift

Query: "Has the codebase drifted from its original architecture? Are there files or modules that violate the established patterns?"

Interpretation:
- Drift score > 0.7 → add findings to architecture category (Category 3)
- Each drifted file → `detection` node in thinking-graph
- Drift patterns that match AI antipatterns (e.g., "new singleton introduced despite DI pattern") → escalate severity

### Complexity Growth

Query: "Which files or functions have grown in complexity recently? Are there emerging God classes or deeply nested logic?"

Interpretation:
- Complexity alerts → cross-reference with Category 1 (Code Structure) findings
- New complexity since last session → possible regression from AI-generated additions

### Structural Quality

Query: "Rate the overall structural quality. Are there unnecessary layers, missing abstractions, or architectural smell clusters?"

Interpretation:
- Quality score < 0.6 → flag as high-severity architecture issue
- Smell clusters → relate findings with `supports` edges in thinking-graph

## Signal Merging

vibe-check findings are higher-level than grep-based native detection. They provide context and clustering rather than line-level findings. Merge strategy:

1. For each vibe-check finding, check if native detection already found the same issue at a more specific level
2. If yes: enrich the native finding with vibe-check context (add description, relate nodes)
3. If no: add as a new finding at file/module level with the vibe-check description
4. Tag all vibe-check findings with `source: "vibe-check"`
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/shared/vibe-check-integration.md
git commit -m "feat(premium-core): add vibe-check-mcp integration reference

Architecture drift, complexity growth, and structural quality signal
consumption with graceful degradation and merging strategy."
```

---

## Task 4: Create Makeover Orchestration Reference

**Files:**
- Create: `plugins/premium-core/references/makeover.md`

- [ ] **Step 1: Write the makeover orchestration flow**

Create `plugins/premium-core/references/makeover.md` with this content:

```markdown
# Anti-AI Quality Makeover

A single invocation that transforms an AI-generated codebase into human-quality code. Scans everything, fixes everything it can, surfaces only novel product decisions.

## The One Rule

Auto-fix everything unless:
1. It changes what the end user sees or does, AND
2. No installed skill (marketing-skills, platform design system, HIG) has a recommendation for it

If a marketing-skills skill covers the change (onboarding step count, paywall layout, pricing structure), auto-fix per that playbook. The pause-and-ask set should be near-zero.

## Invocation

```
/premium-core reasoning makeover
```

Or invoked automatically as part of `/premium-ios audit`, `/premium-android audit`, `/premium-web audit` when running the `full` orchestrator.

## Flow

### Step 1: Recall

```
recall({ query: "anti-ai makeover", crossProject: true })
recall({ type: "pattern", query: "AI antipattern" })
recall({ type: "decision", query: "makeover" })
```

Retrieve:
- Prior makeover findings for this project (recurrence detection)
- Cross-project patterns (what AI agents always get wrong)
- Past user decisions (auto-apply same decision if same situation)

### Step 2: Frame

```
think({
  thought: "Anti-AI quality makeover for [platform] project at [path]",
  type: "thought",
  thoughtNumber: 1,
  totalThoughts: 9,
  nextThoughtNeeded: true
})
```

### Step 3: Detect (parallel)

Run all signal sources in parallel:

**3a. Native pattern detection:**
- Load `shared/anti-ai-detection-rules.md` (categories 1-11)
- Load platform-specific `detection-rules.md` overlay (categories 12-15)
- Execute detection commands per category
- Each finding → `think({ type: "detection", ... })`

**3b. vibe-check-mcp (if available):**
- Query architecture drift, complexity growth, structural quality
- Each finding → `think({ type: "detection", source: "vibe-check", ... })`

**3c. Factory Droids (if `droid` on PATH):**
- Run `droid exec` prompts per `shared/factory-integration.md`
- Parse JSON output
- Each finding → `think({ type: "detection", source: "factory", ... })`

### Step 4: Relate

Connect findings to principles and to each other:

```
relate(finding, "violates", "?SRP")      // or DRY, KISS, YAGNI, SoC, DIP, OCP
relate(finding, "supports", sibling)      // cluster related patterns
relate(finding, "addresses", priorDebt)   // recurrence from past sessions
```

Cluster detection: if >3 findings share the same category in the same module, create a summary `tech_debt` node:
```
think({
  thought: "Module [name] has systematic [category] antipatterns: [list]",
  type: "tech_debt",
  severity: "high",
  effort: "medium"
})
```

### Step 5: Classify

For each finding, determine fix behavior:

```
auto-fix:
  - No user-facing behavior change, OR
  - Behavior change but a marketing-skills recommendation covers it, OR
  - Behavior change but a prior user decision in the graph covers it

novel-decision (pause):
  - Changes user-facing behavior, AND
  - No skill recommendation exists, AND
  - No prior decision in the graph covers it
```

Expected ratio: >95% auto-fix, <5% novel-decision.

### Step 6: Fix (parallel where independent)

**Auto-fixes:** Execute in dependency order. For each:
1. Apply the fix
2. Create decision node:
   ```
   think({
     thought: "Fixed: [description]",
     type: "decision",
     relates: [
       { type: "addresses", targetId: "<detection nodeId>" }
     ]
   })
   ```

**Playbook-fixes:** For findings covered by marketing-skills:
1. Invoke the relevant skill (e.g., `paywall-upgrade-cro`, `onboarding-cro`)
2. Apply its recommendation
3. Create decision node with `depends_on` → the skill recommendation

**Novel decisions:** Collect into a list. Present after all auto-fixes complete.

### Step 7: Verify

Re-scan all fixed areas:
- Run the same detection commands on changed files
- Each verified fix → `think({ type: "code_fact", thought: "Verified: [fix]" })`
- Each regression (fix introduced new antipattern) → escalate, re-fix

### Step 8: Learn

Persist what was discovered:

```
learn({
  content: "This project's AI agent over-abstracts auth: AuthServiceProtocol → AuthService → AuthManager all collapse to one class",
  type: "pattern",
  crossProject: false
})

learn({
  content: "AI agents in Swift consistently generate @StateObject instead of @State with @Observable",
  type: "pattern",
  crossProject: true
})

learn({
  content: "Catch-all error handling in network layers is the most common AI antipattern across all platforms",
  type: "insight",
  crossProject: true
})
```

### Step 9: Report

Output format:

```
## Anti-AI Quality Makeover Report

### Signal Sources
- Native detection: ✓ (11 categories)
- vibe-check-mcp: ✓ / ✗ not available
- Factory Droids: ✓ / ✗ not available

### Summary
- Total findings: [N]
- Auto-fixed: [N] ([%])
- Playbook-fixed: [N] ([%]) (via marketing-skills)
- Novel decisions: [N] ([%])
- Recurrences from prior sessions: [N]

### Changelog (by category)

#### Code Structure ([N] findings)
- [file:line] Inlined single-use AuthServiceProtocol into AuthManager
- [file:line] Split UserViewModel (847 LOC) into UserProfileVM + UserSettingsVM

#### Error Handling ([N] findings)
- [file:line] Replaced empty catch with typed NetworkError handling
- [file:line] Removed try? on UserDefaults read (infallible)

[... continues for each category with findings ...]

### Decisions Needed
[If any — list with context and options]

### Recurrence Alerts
[Patterns that reappeared after being fixed in a prior session]
```

## Subsequent Runs

Each session builds on the previous:

- **Session 1:** Detect 40+ findings → fix ~38 → ask about ~2 → learn patterns
- **Session 2:** Recall patterns → targeted scan → detect ~10 → fix all → learn refinements
- **Session 3:** Recall → detect ~2 residual → fix → codebase is clean

The graph's `recall()` makes each subsequent run faster and more targeted.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/makeover.md
git commit -m "feat(premium-core): add makeover orchestration reference

9-step flow: recall → frame → detect (3 signal layers parallel) →
relate �� classify → fix (auto/playbook/novel) → verify → learn → report.
Includes thinking-graph integration, marketing-skills delegation,
recurrence detection, and cross-session learning."
```

---

## Task 5: Restructure Reasoning Skill as Router

**Files:**
- Create: `plugins/premium-core/references/reasoning-standalone.md`
- Modify: `plugins/premium-core/skills/reasoning/SKILL.md`

- [ ] **Step 1: Read the current reasoning SKILL.md**

```bash
cat plugins/premium-core/skills/reasoning/SKILL.md
```

- [ ] **Step 2: Move current content to standalone reference**

Create `plugins/premium-core/references/reasoning-standalone.md` with the exact content of the current SKILL.md (lines 1-271), preserving every section.

- [ ] **Step 3: Rewrite SKILL.md as a router**

Replace `plugins/premium-core/skills/reasoning/SKILL.md` with:

```markdown
---
name: reasoning
description: Use when making sense of a problem, debugging, choosing between approaches, or running a quality makeover. Routes to standalone reasoning, anti-AI makeover, structured diagnosis, or architecture decision flows via thinking-graph.
---

# Structured Reasoning

Routes to the right reasoning workflow based on the sub-command.

## Sub-Commands

| Sub-command | Reference | Purpose |
|---|---|---|
| (none) | `references/reasoning-standalone.md` | Standalone thinking-graph reasoning — the 6-step Recall → Frame → Reason → Research → Decide → Learn flow |
| `makeover` | `references/makeover.md` | Anti-AI quality makeover — detect/classify/fix/verify/learn/report across all antipattern categories |
| `diagnose` | `references/reasoning-standalone.md` | Structured debugging — same flow as standalone, framed for bug investigation |
| `decide` | `references/reasoning-standalone.md` | Architecture decision — same flow as standalone, framed for decision-making |

## Routing

### Default (no sub-command)

Read `references/reasoning-standalone.md` and follow the 6-step protocol exactly.

### `makeover`

Read `references/makeover.md` and follow the 9-step makeover flow. This invokes:
- `references/shared/anti-ai-detection-rules.md` — universal detection taxonomy
- `references/shared/factory-integration.md` — Factory Droids signals (if available)
- `references/shared/vibe-check-integration.md` — vibe-check-mcp signals (if available)
- Platform-specific `detection-rules.md` from the active platform plugin

### `diagnose`

Read `references/reasoning-standalone.md`. Frame the problem as a bug investigation:
- Step 2 (Frame): type the initial thought as `detection` not `thought`
- Step 3 (Reason): focus on `code_fact` nodes for observations, `assumption` nodes for hypotheses
- Step 5 (Decide): the decision is the root cause + fix

### `decide`

Read `references/reasoning-standalone.md`. Frame as an architecture decision:
- Step 2 (Frame): type as `thought` describing the decision to make
- Step 3 (Reason): create `assumption` nodes for each option's trade-offs
- Step 4 (Research): always research — check Context7 docs, existing implementations
- Step 5 (Decide): type as `decision` with `depends_on` edges to the key trade-offs
- Step 6 (Learn): always learn — architecture decisions are worth persisting
```

- [ ] **Step 4: Verify the router structure**

```bash
wc -l plugins/premium-core/skills/reasoning/SKILL.md
# Expected: ~55-65 lines (concise router)
wc -l plugins/premium-core/references/reasoning-standalone.md
# Expected: ~271 lines (original content preserved)
```

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/skills/reasoning/SKILL.md plugins/premium-core/references/reasoning-standalone.md
git commit -m "refactor(premium-core): restructure reasoning as router skill

Move standalone reasoning protocol to references/reasoning-standalone.md.
Rewrite SKILL.md as router dispatching to sub-commands: default (standalone),
makeover (anti-AI quality makeover), diagnose (debugging), decide (architecture).
Each sub-command loads its specific reference doc."
```

---

## Task 6: Add vibe-check-mcp to plugin.json

**Files:**
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`

- [ ] **Step 1: Read current plugin.json**

```bash
cat plugins/premium-core/.claude-plugin/plugin.json
```

- [ ] **Step 2: Add vibe-check-mcp to mcpServers**

Add this entry after the `knowledge-graph` server in the `mcpServers` object:

```json
"vibe-check": {
  "command": "npx",
  "args": ["-y", "@pv-bhat/vibe-check-mcp"],
  "env": {}
}
```

- [ ] **Step 3: Bump version**

Update the `"version"` field from `"1.11.0"` to `"2.0.0"` — this is a major feature addition.

- [ ] **Step 4: Update description if needed**

The current description mentions "thinking-graph, context7, better-icons MCP servers." Update to include vibe-check:

```json
"description": "Shared research, growth, and audit skills for premium orchestrator plugins. Multi-provider web research (Firecrawl, Perplexity, Tavily), CRO growth sequence, copy humanization, anti-AI quality makeover, and cross-platform audit. MCP: thinking-graph, context7, better-icons, knowledge-graph, vibe-check."
```

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-core/.claude-plugin/plugin.json
git commit -m "feat(premium-core): add vibe-check-mcp server, bump to 2.0.0

Add vibe-check MCP server for architecture drift and structural quality
signals. Bump major version for anti-AI makeover feature addition."
```

---

## Task 7: Expand Audit Checklist with New Categories

**Files:**
- Modify: `plugins/premium-core/references/audit-checklist.md`

- [ ] **Step 1: Read current checklist**

```bash
cat plugins/premium-core/references/audit-checklist.md
```

- [ ] **Step 2: Add new category sections**

After the existing `## Security` section (line ~26) and before `## Performance`, insert:

```markdown
## Code Structure
| Check | Detection | Pass Criteria |
|---|---|---|
| No single-use abstractions | Scan for functions called once, 1:1 interface-impl | Zero unnecessary abstractions |
| No God classes | Classes >500 LOC or >10 public methods | All classes <500 LOC, <10 public methods |
| No premature generalization | Base<T>/Abstract* with single subclass | Zero single-subclass abstractions |

## Architecture
| Check | Detection | Pass Criteria |
|---|---|---|
| No cargo-cult patterns | Factory/Singleton/Builder without justification | All patterns serve a clear purpose |
| No redundant layers | Layer count per request path | ≤3 layers for simple CRUD |
| Project style alignment | DI/architecture pattern consistency | 100% alignment with project conventions |

## Error Handling
| Check | Detection | Pass Criteria |
|---|---|---|
| No silent swallowing | Empty catch blocks, silent try? | Zero empty catch blocks |
| No catch-all handlers | Generic exception catching | All catch blocks use specific error types |
| No inappropriate fallbacks | Return nil/empty on error without context | All error paths have typed recovery |
```

After the existing `## Performance` section, insert:

```markdown
## Testing Quality
| Check | Detection | Pass Criteria |
|---|---|---|
| No coverage theater | Assertion density analysis | >1 meaningful assertion per test |
| No implementation coupling | Tests reference only public API | Zero private method references in tests |
| Edge case coverage | Error/failure/boundary test scan | Every module has error path tests |

## Naming & Comments
| Check | Detection | Pass Criteria |
|---|---|---|
| No generic names | handleClick, processData, utils.ts scan | Zero generic function/file names |
| No AI comment artifacts | "This function handles..." scan | Zero AI-generated comments |
| No stale TODOs | TODO/FIXME without linked issue | Zero unactionable TODOs |

## Dependencies
| Check | Detection | Pass Criteria |
|---|---|---|
| No trivial packages | Package size vs usage analysis | Zero packages replaceable by <20 LOC |
| No unused imports | Import usage scan | Zero unused imports |
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/references/audit-checklist.md
git commit -m "feat(premium-core): expand audit checklist with anti-AI categories

Add Code Structure, Architecture, Error Handling, Testing Quality,
Naming & Comments, and Dependencies as pass/fail audit areas alongside
existing Accessibility, Security, Performance, Copy, and Monetization."
```

---

## Task 8: Update Cross-Platform Audit Reference

**Files:**
- Modify: `plugins/premium-core/references/audit.md`

- [ ] **Step 1: Read current audit.md**

```bash
cat plugins/premium-core/references/audit.md
```

- [ ] **Step 2: Add shared detection rules reference**

After `## Step 2: Detect Platform` (line ~15), add:

```markdown
## Step 2b: Load Detection Rules

Load the universal anti-AI detection rules:
- Read `references/shared/anti-ai-detection-rules.md` — categories 1-11
- Read the platform-specific `detection-rules.md` from the active plugin — categories 12-15

These are the source of truth for what to scan and how to fix.
```

- [ ] **Step 3: Add signal source section**

After `## Step 3: Run Checks` (line ~27), add:

```markdown
## Step 3b: External Signal Sources (optional)

If available, query additional signal sources in parallel with native checks:

**vibe-check-mcp:** Query for architecture drift, complexity growth, structural quality. See `references/shared/vibe-check-integration.md`.

**Factory Droids:** Run `droid exec` audit prompts per category. See `references/shared/factory-integration.md`.

Merge external findings with native findings. Deduplicate by file:line:category. Tag each finding with its source.
```

- [ ] **Step 4: Update report example**

In the report section (around line ~61), update the example to include the new categories:

```markdown
### Example Report Output

```
Platform: iOS (SwiftUI, iOS 26)
Signal Sources: Native ✓ | vibe-check ✓ | Factory ✗

Code Structure:  ✗ 3 single-use abstractions, 1 God class
Error Handling:  ✗ 5 empty catch blocks, 2 silent try?
Architecture:    ✗ 2 cargo-cult singletons, 1 redundant layer
Testing:         ✗ Coverage theater (92% coverage, 0.3 assertion density)
Security:        ✓ No issues
Performance:     ✗ 1 N+1 query
Naming:          ✗ 4 generic function names, 2 generic file names
Comments:        ✗ 12 AI disclaimer comments, 3 restating comments
Dependencies:    ✓ No issues
Copy:            ✗ 6 AI-isms detected
Accessibility:   ✓ Passed
Monetization:    ✓ Passed

Auto-fixable: 38/42 (90%)
Playbook-fixable: 3/42 (7%) via marketing-skills
Novel decisions: 1/42 (2%)
```
```

- [ ] **Step 5: Add makeover integration**

After the recommendations section, add:

```markdown
## Full Makeover Mode

When invoked via `/premium-core reasoning makeover` or as part of a `full` orchestrator run, the audit switches to makeover mode:

1. All findings are auto-fixed (not just reported)
2. Thinking-graph records all findings, fixes, and learnings
3. Marketing-skills playbooks are consulted for UX-affecting changes
4. Only truly novel product decisions pause for user input

See `references/makeover.md` for the complete 9-step flow.
```

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-core/references/audit.md
git commit -m "feat(premium-core): integrate anti-AI detection into cross-platform audit

Add shared detection rules loading, external signal source integration
(vibe-check-mcp, Factory Droids), expanded report format with new
categories, and makeover mode reference."
```

---

## Task 9: Expand iOS Detection Rules and Audit

**Files:**
- Modify: `plugins/premium-ios/references/detection-rules.md`
- Modify: `plugins/premium-ios/references/audit.md`

- [ ] **Step 1: Read current iOS detection rules**

```bash
cat plugins/premium-ios/references/detection-rules.md
```

- [ ] **Step 2: Add shared base reference at the top**

After the `## How to Use` section (line ~10), add:

```markdown
## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are iOS-specific overlays (categories 12-15) plus the existing platform-specific areas.

When running an audit, load the shared base FIRST, then apply these overlays.
```

- [ ] **Step 3: Expand the existing architecture area**

In the `## Area: architecture` section (line ~53), add these iOS-specific AI antipatterns after the existing checks:

```markdown
### AI Architecture Antipatterns (iOS-specific)
- `@StateObject` in iOS 26+ project (should be `@State` + `@Observable`)
- Manual `URLSession` wrapper when project uses a networking library
- `UserDefaults` wrapper class that adds no behavior
- Coordinator pattern when `NavigationStack` with path handles it
- MVVM with `ObservableObject` when MVI with `@Observable` is the project pattern
```

- [ ] **Step 4: Expand the copy area to reference anti-AI shared rules**

In the `## Area: copy` section (line ~135), add:

```markdown
### Extended Anti-AI Copy Detection
In addition to the humanizer's 24 AI-ism categories, also check for:
- AI conversation artifacts in comments: `// Sure!`, `// Here's`, `// As requested`
- Generic names: `handleTap`, `processData`, `configureView` (see shared base Category 7)
- Over-documentation on private methods (see shared base Category 8)
```

- [ ] **Step 5: Add new iOS overlay areas**

Append these new areas at the end of the file:

```markdown
## Area: swiftui-antipatterns

### What to check
- `NavigationStack` nested >2 levels when flat path-based navigation would work
- `GeometryReader` used for responsive layout (should use `ViewThatFits`, `Layout` protocol, or `containerRelativeFrame`)
- `.sheet()` and `.fullScreenCover()` on every screen without differentiation
- `@State` managing shared state across multiple views (should be `@Observable` model)
- Manual `onAppear { Task { ... } }` data loading instead of `.task {}` modifier
- `List { ForEach { ... } }` where plain `ForEach` in `ScrollView` would perform better
- Inline `Color(red:green:blue:)` instead of design token colors

### Status grades
- ✗ SwiftUI antipatterns detected: [count] findings
- ⚠ Some patterns acceptable in context (justified in code comments)
- ✓ Idiomatic SwiftUI throughout

## Area: ai-ui-patterns

### What to check
Extends the existing Generic Native AI UI Audit. Full "AI demo app" detection:

- **Card-ification**: Every content piece in a rounded-corner card with shadow — check `RoundedRectangle` and `.shadow()` frequency vs distinct visual treatments
- **Glass overuse**: `.glassEffect` or `.ultraThinMaterial` on >30% of surfaces
- **Dashboard tiles**: `LazyVGrid` with metric cards on non-dashboard apps
- **Hero headers**: Large title + subtitle + image at top of non-landing screens
- **Decorative empty states**: Illustration-heavy empty states with no clear CTA
- **Particle/confetti/glow**: Animation effects that don't celebrate a user achievement
- **Uniform spacing**: Every gap is the same value (no visual hierarchy via spacing variation)
- **Inter/SF Pro monotony**: No typographic personality — just system font at different weights
- **Perfect symmetry**: Grid-locked layouts with no organic visual flow
- **Settings card gallery**: Settings screen where every option is a card instead of grouped list

### Status grades
- ✗ AI UI patterns detected: [count] findings — run makeover
- ⚠ Some patterns present but intentional (justified)
- ✓ UI feels intentional and human-designed

## Area: ios-accessibility-antipatterns

### What to check
AI-generated accessibility issues (beyond standard a11y audits):

- Hardcoded font sizes instead of Dynamic Type (`.font(.system(size: 16))` vs `.font(.body)`)
- Missing `accessibilityLabel` on custom interactive elements
- Touch targets below 44x44pt (check frame sizes on Button, tap gesture views)
- Color-only status indicators (no icon or text fallback)
- Decorative images marked as informative (missing `accessibilityHidden(true)`)
- Focus order following view hierarchy not logical flow
- Missing `accessibilityAction` alternatives for gesture-only interactions

### Status grades
- ✗ AI accessibility antipatterns detected: [count]
- ✓ Accessibility follows HIG throughout
```

- [ ] **Step 6: Read current iOS audit.md**

```bash
cat plugins/premium-ios/references/audit.md
```

- [ ] **Step 7: Add anti-AI makeover integration to iOS audit**

After `## Step 2: Run Detection` (line ~32), add:

```markdown
### Load Shared Anti-AI Rules
Before running platform-specific detection, load `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run universal detection commands alongside iOS-specific checks.
```

Expand the `### Generic Native AI UI Audit` section (line ~65) to reference the new `ai-ui-patterns` area:

```markdown
### Generic Native AI UI Audit (expanded)
Run the full `ai-ui-patterns` detection area from `detection-rules.md`. This extends the original 5-check audit to the complete "AI demo app" detection covering card-ification, glass overuse, dashboard tiles, spacing uniformity, and typographic monotony.
```

After `## Step 9: Present Report` (line ~249), add:

```markdown
## Step 10: Makeover Mode (when invoked via reasoning makeover)

If this audit was invoked through `/premium-core reasoning makeover`:
1. Auto-fix all findings per the shared detection rules' auto-fix behavior
2. Consult marketing-skills for UX-affecting changes (onboarding, paywall, pricing)
3. Record all findings and fixes in thinking-graph
4. Re-scan to verify fixes
5. Present makeover report (see `premium-core/references/makeover.md`)
```

- [ ] **Step 8: Commit**

```bash
git add plugins/premium-ios/references/detection-rules.md plugins/premium-ios/references/audit.md
git commit -m "feat(premium-ios): expand detection rules with anti-AI overlay categories

Add swiftui-antipatterns, ai-ui-patterns, and ios-accessibility-antipatterns
areas. Reference shared base (categories 1-11). Expand Generic Native AI
UI Audit. Add makeover mode integration to audit flow."
```

---

## Task 10: Expand Android Detection Rules and Audit

**Files:**
- Modify: `plugins/premium-android/references/detection-rules.md`
- Modify: `plugins/premium-android/references/audit.md`

- [ ] **Step 1: Read current Android detection rules**

```bash
cat plugins/premium-android/references/detection-rules.md
```

- [ ] **Step 2: Add shared base reference at the top**

After `## How to Use` (line ~10), add:

```markdown
## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are Android-specific overlays (categories 12-15) plus the existing platform-specific areas.

When running an audit, load the shared base FIRST, then apply these overlays.
```

- [ ] **Step 3: Expand the architecture area with Android-specific AI antipatterns**

In the `## Area: architecture` section (line ~30), add:

```markdown
### AI Architecture Antipatterns (Android-specific)
- Manual `ViewModel` factory when Hilt `@HiltViewModel` handles it
- `Repository` wrapping a single `Dao` call with no added logic
- `SharedPreferences` wrapper class that adds no behavior over direct access
- Fragment-based navigation when single-Activity + Compose Navigation handles it
- MutableStateFlow exposed publicly instead of Orbit MVI `intent { }` blocks
```

- [ ] **Step 4: Add new Android overlay areas**

Append at the end of the file:

```markdown
## Area: compose-antipatterns

### What to check
- Unstable parameters causing unnecessary recomposition (non-data-class params, lambdas not remembered)
- State managed in leaf composables instead of hoisted to ViewModel
- `remember {}` holding values that should survive configuration changes (`rememberSaveable` or ViewModel)
- `LaunchedEffect(Unit)` used as init block instead of ViewModel init
- Side effects (network calls, DB writes) inside composable scope
- `Modifier` chains >10 deep without extraction into custom modifier
- Inline `Color(0xFF...)` instead of MaterialTheme color tokens

### Status grades
- ✗ Compose antipatterns detected: [count]
- ✓ Idiomatic Compose throughout

## Area: ai-ui-patterns

### What to check
Extends the existing Native Restraint Audit. Full "AI demo app" detection for Android:

- **Material purple/pink**: Default Material 3 seed color never customized — check `colorScheme` in Theme.kt
- **Uniform corners**: Same `RoundedCornerShape(8.dp)` on every surface — check shape usage diversity
- **Card-ification**: Every list item, setting, or content block in a `Card` composable
- **Faux dashboards**: `LazyVerticalGrid` with metric tiles on non-dashboard apps
- **Glow/shimmer/parallax**: Animation effects as generic "premium" decoration
- **iOS imitation**: Frosted glass effects, swipe-to-go-back, iOS-style tab bar at bottom with labels
- **Bottom nav overload**: `NavigationBar` with >5 items
- **Uniform elevation**: Every surface at the same `tonalElevation` — no visual hierarchy

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI feels intentional and Material 3 native

## Area: android-accessibility-antipatterns

### What to check
- Missing `contentDescription` on `Icon`, `Image`, and custom clickable composables
- Touch targets below 48dp (check `Modifier.size()` on interactive elements)
- Missing `semantics { }` blocks on custom interactive components
- Color-only status indicators (no icon or text fallback)
- Missing TalkBack traversal order (`Modifier.semantics { traversalIndex = ... }`)
- `clickable {}` without `role = Role.Button` in semantics

### Status grades
- ✗ AI accessibility antipatterns detected: [count]
- ✓ Accessibility follows Material guidelines throughout
```

- [ ] **Step 5: Read current Android audit.md**

```bash
cat plugins/premium-android/references/audit.md
```

- [ ] **Step 6: Add anti-AI integration to Android audit**

After `## Step 2: Run Detection` (line ~15), add:

```markdown
### Load Shared Anti-AI Rules
Before running platform-specific detection, load `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run universal detection commands alongside Android-specific checks.
```

Expand the `### Native Restraint Audit` section (line ~32) to reference the new area:

```markdown
### Native Restraint Audit (expanded)
Run the full `ai-ui-patterns` detection area from `detection-rules.md`. This extends the original 5-check audit to cover Material purple defaults, uniform corners/elevation, card-ification, iOS imitation patterns, and bottom nav overload.
```

After the last step (`## Step 6: Present Report`), add:

```markdown
## Step 7: Makeover Mode (when invoked via reasoning makeover)

If this audit was invoked through `/premium-core reasoning makeover`:
1. Auto-fix all findings per the shared detection rules' auto-fix behavior
2. Consult marketing-skills for UX-affecting changes (onboarding, paywall, pricing)
3. Record all findings and fixes in thinking-graph
4. Re-scan to verify fixes
5. Present makeover report (see `premium-core/references/makeover.md`)
```

- [ ] **Step 7: Commit**

```bash
git add plugins/premium-android/references/detection-rules.md plugins/premium-android/references/audit.md
git commit -m "feat(premium-android): expand detection rules with anti-AI overlay categories

Add compose-antipatterns, ai-ui-patterns, and android-accessibility-antipatterns
areas. Reference shared base (categories 1-11). Expand Native Restraint Audit.
Add makeover mode integration to audit flow."
```

---

## Task 11: Expand Web Detection Rules (Next.js, Astro, React Router)

**Files:**
- Modify: `plugins/premium-web/references/nextjs/detection-rules.md`
- Modify: `plugins/premium-web/references/astro/detection-rules.md`
- Modify: `plugins/premium-web/references/react-router/detection-rules.md`

- [ ] **Step 1: Read all three web detection rules files**

```bash
cat plugins/premium-web/references/nextjs/detection-rules.md
cat plugins/premium-web/references/astro/detection-rules.md
cat plugins/premium-web/references/react-router/detection-rules.md
```

- [ ] **Step 2: Add shared base reference to each file**

Add after `## How to Use` in each file:

```markdown
## Shared Base

This file extends the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). The areas below are web/framework-specific overlays plus existing areas.

When running an audit, load the shared base FIRST, then apply these overlays.
```

- [ ] **Step 3: Add web overlay areas to Next.js detection rules**

Append to `plugins/premium-web/references/nextjs/detection-rules.md`:

```markdown
## Area: nextjs-antipatterns

### What to check
- `"use client"` on components that could be Server Components (no useState/useEffect/event handlers)
- `useEffect` for data fetching instead of Server Components or Route Handlers
- Client-side `fetch` in `useEffect` when `getServerSideProps` / server actions would work
- `useState` + `useEffect` for data that should live in server component props
- Nested `layout.tsx` files creating unnecessary layout nesting
- `next/dynamic` with `ssr: false` on components that don't need client-only rendering

### Status grades
- ✗ Next.js antipatterns detected: [count]
- ✓ Idiomatic Next.js App Router usage

## Area: ai-ui-patterns

### What to check
The "AI demo app" look for web:

- **SaaS template order**: Hero → Features grid → Pricing → CTA always in that exact order
- **shadcn/ui cargo-cult**: Components used with zero customization — default Zinc palette, default radii
- **Dark mode = inverted**: No separate dark palette, just `dark:` variants flipping light values
- **Tailwind soup**: `className` strings >100 characters — extract to component or `cn()` utility
- **Magic numbers**: `w-[237px]`, `mt-[13px]` — arbitrary values defeating the design system
- **Copy-paste responsive**: `md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` on every grid
- **Inter/Figtree everywhere**: System font with no typographic personality
- **Pastel gradient sameness**: Backgrounds using purple-to-blue or pink-to-orange gradients
- **Missing states**: No loading, error, or empty states — just the happy path
- **Div soup**: `<div role="button">` instead of `<button>`, `<div>` list items instead of `<li>`

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
- ARIA theater: `aria-label` on decorative divs, roles on wrong elements
- Missing alt text on `<img>` or generic alt="image"
- Tab order following DOM not logical flow
- Color-only status indicators
- Touch/click targets below 44x44px on interactive elements
- Missing `<label>` elements on form inputs (using placeholder as label)
- Heading level skips (h1 → h3)
- Missing skip-to-content link

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
```

- [ ] **Step 4: Add web overlay areas to Astro detection rules**

Append to `plugins/premium-web/references/astro/detection-rules.md`:

```markdown
## Area: astro-antipatterns

### What to check
- `client:load` on components that could be static `.astro` files
- React/Vue/Svelte components for content that has no interactivity
- Islands with `client:visible` on above-the-fold content (should be `client:load` or static)
- Missing `transition:animate` on View Transitions-eligible pages
- Fetching data in client-side JS when Astro content collections or `Astro.glob()` would work

### Status grades
- ✗ Astro antipatterns detected: [count]
- ✓ Idiomatic Astro usage — static-first, islands only where needed

## Area: ai-ui-patterns

### What to check
Same as Next.js `ai-ui-patterns` area — the "AI demo app" look is framework-agnostic. Apply all the same checks (SaaS template order, Tailwind soup, magic numbers, missing states, div soup, etc.)

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
Same as Next.js `web-accessibility-antipatterns` area. Apply all checks.

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
```

- [ ] **Step 5: Add web overlay areas to React Router detection rules**

Append to `plugins/premium-web/references/react-router/detection-rules.md`:

```markdown
## Area: react-router-antipatterns

### What to check
- Client-side `useEffect` data fetching instead of `loader` functions
- Form submission via `onSubmit` + `fetch` instead of `action` functions
- Missing `<Await>` for deferred data — blocking render on slow data
- `useNavigate()` for programmatic navigation where `<Link>` would work
- Route-level `ErrorBoundary` missing (falls through to root error)

### Status grades
- ✗ React Router antipatterns detected: [count]
- ✓ Idiomatic React Router v7 usage

## Area: ai-ui-patterns

### What to check
Same as Next.js `ai-ui-patterns` area. Apply all checks.

### Status grades
- ✗ AI UI patterns detected: [count] — run makeover
- ✓ UI has distinct personality and follows web standards

## Area: web-accessibility-antipatterns

### What to check
Same as Next.js `web-accessibility-antipatterns` area. Apply all checks.

### Status grades
- ✗ AI web accessibility antipatterns detected: [count]
- ✓ WCAG 2.1 AA compliant
```

- [ ] **Step 6: Commit**

```bash
git add plugins/premium-web/references/nextjs/detection-rules.md plugins/premium-web/references/astro/detection-rules.md plugins/premium-web/references/react-router/detection-rules.md
git commit -m "feat(premium-web): expand detection rules with anti-AI overlay categories

Add framework-specific antipatterns (nextjs-antipatterns, astro-antipatterns,
react-router-antipatterns), ai-ui-patterns (the AI demo app look for web),
and web-accessibility-antipatterns. Reference shared base (categories 1-11)."
```

---

## Task 12: Update Marketplace Metadata

**Files:**
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Read marketplace.json**

```bash
cat .claude-plugin/marketplace.json
```

- [ ] **Step 2: Update premium-core entry**

Update the `premium-core` plugin entry:
- Version: `"1.9.1"` → `"2.0.0"`
- Description: Update to mention anti-AI makeover
- Keywords: Add `"anti-ai"`, `"makeover"`, `"factory-droids"`, `"vibe-check"`

```json
{
  "name": "premium-core",
  "source": "./plugins/premium-core",
  "description": "Premium core — anti-AI quality makeover, thinking-graph, context7, better-icons, vibe-check MCP servers. Shared reasoning, research, growth CRO, humanize, audit, and full-stack orchestration workflows.",
  "version": "2.0.0",
  "category": "premium",
  "keywords": [
    "anti-ai",
    "makeover",
    "reasoning",
    "research",
    "firecrawl",
    "perplexity",
    "growth",
    "cro",
    "audit",
    "shared",
    "thinking-graph",
    "context7",
    "better-icons",
    "vibe-check",
    "factory-droids"
  ]
}
```

- [ ] **Step 3: Bump marketplace version**

Update root `metadata.version` from `"3.2.0"` to `"4.0.0"` — this is a major marketplace release.

- [ ] **Step 4: Commit**

```bash
git add .claude-plugin/marketplace.json
git commit -m "chore: bump marketplace to 4.0.0, premium-core to 2.0.0

Update marketplace metadata for anti-AI quality makeover release.
Add anti-ai, makeover, factory-droids, vibe-check keywords."
```

---

## Self-Review Checklist

### Spec Coverage

| Spec Section | Task(s) |
|---|---|
| Philosophy & Identity | Task 4 (makeover.md — The One Rule) |
| Signal Sources (3 layers) | Tasks 1, 2, 3, 6 |
| Universal Categories 1-11 | Task 1 |
| iOS Overlay 12-15 | Task 9 |
| Android Overlay 12-15 | Task 10 |
| Web Overlay 12-15 | Task 11 |
| Thinking-Graph Integration | Task 4 (makeover.md — Steps 1,4,8) |
| Reasoning Skill Restructure | Task 5 |
| Audit Checklist Expansion | Task 7 |
| Cross-Platform Audit Update | Task 8 |
| Factory Droids Integration | Task 2 |
| vibe-check-mcp Integration | Tasks 3, 6 |
| Marketplace Metadata | Task 12 |
| React Native (future) | Noted in spec as future — no task needed |

### Placeholder Scan

No TBDs, TODOs, or "implement later" found. All code blocks are complete. All file paths are exact.

### Type/Name Consistency

- "anti-ai-detection-rules.md" used consistently across all references
- "makeover.md" used consistently
- "reasoning-standalone.md" used consistently
- Sub-command names: `makeover`, `diagnose`, `decide` — consistent across SKILL.md and references
- Detection area names: `ai-ui-patterns`, `swiftui-antipatterns`, `compose-antipatterns`, framework-specific antipatterns — consistent naming pattern
