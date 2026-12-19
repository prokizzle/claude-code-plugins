# Anti-AI Detection Rules Taxonomy

A comprehensive reference for identifying AI-generated or low-quality code patterns across 11 categories. Used by premium code audits and the anti-AI quality makeover skill.

## 1. Code Structure Antipatterns

### God Classes
**Pattern**: Classes with >500 lines, 10+ responsibilities, deeply nested methods.
**Grep**: `class \w+ {\n(?:.*\n){500,}` (line count check)
**Severity**: HIGH
**Auto-fix**: Split into focused classes by concern

### Excessive Abstraction
**Pattern**: 4+ layers of indirection (interface → adapter → wrapper → proxy), unused base classes.
**Grep**: `(interface|abstract class|extends|implements)` appearing >3x per method
**Severity**: MEDIUM
**Auto-fix**: Flatten unnecessary layers, keep only semantic abstractions

### Wrapper Proliferation
**Pattern**: Classes that only delegate to internal fields, no logic added.
**Grep**: `this\.\w+ = \w+;` with only getters/setters
**Severity**: MEDIUM
**Auto-fix**: Remove wrapper, use composition directly

### Circular Dependencies
**Pattern**: A imports B, B imports A (detectable via module analysis).
**Grep**: Requires AST analysis, not regex-detectable
**Severity**: HIGH
**Auto-fix**: Extract shared interface to third module

## 2. Error Handling Antipatterns

### Empty Catch Blocks
**Pattern**: `catch (Exception e) {}` or `catch (Exception e) { /* empty */ }`
**Grep**: `catch\s*\([^)]*\)\s*{\s*(?://.*|\*.*)?}\s*$`
**Severity**: CRITICAL
**Auto-fix**: Log error or re-throw; document if intentional

### Silent try-catch-all
**Pattern**: `try { risky(); } catch (Exception e) { return null; }`
**Grep**: `catch\s*\(\s*Exception\s*\)\s*{\s*return\s+(null|false|void);`
**Severity**: CRITICAL
**Auto-fix**: Catch specific exceptions, log context

### Overly Broad Exception Catching
**Pattern**: Catching `Exception`, `Throwable`, or `Error` when specific type known.
**Grep**: `catch\s*\(\s*(Exception|Throwable|Error)\s*\)`
**Severity**: HIGH
**Auto-fix**: Catch specific exception types

### Missing Error Context
**Pattern**: Errors without context: `throw new Error()` or generic messages.
**Grep**: `throw\s+new\s+\w+Error\(\s*["\']?\s*["\']?\s*\)`
**Severity**: MEDIUM
**Auto-fix**: Add context message with operation and state

## 3. Architecture Antipatterns

### Cargo-Cult Factory Pattern
**Pattern**: Factory returning same type, no polymorphism benefit.
**Grep**: `class \w*Factory {\s*public.*create\w+\(\)\s*{\s*return new \w+`
**Severity**: MEDIUM
**Auto-fix**: Remove factory if no branching logic

### Unnecessary Singleton
**Pattern**: Singleton used for stateless utility (no shared state).
**Grep**: `private static.*instance.*=.*null;.*getInstance\(\)`
**Severity**: MEDIUM
**Auto-fix**: Convert to static methods or module exports

### Redundant Architectural Layers
**Pattern**: Service → Impl, Controller → Service → DAO with 1:1 mapping.
**Grep**: Requires cross-file analysis
**Severity**: MEDIUM
**Auto-fix**: Merge layers with single responsibility

### Feature Envy
**Pattern**: Method accessing another object's fields more than its own.
**Grep**: `(this\.\w+|self\.\w+)` count vs `\w+\.\w+` count per method
**Severity**: MEDIUM
**Auto-fix**: Move method to the class that owns the data

## 4. Testing Antipatterns

### Coverage Theater
**Pattern**: Tests exist but don't assert behavior (no assertions, only mocks).
**Grep**: `\.test\(|describe\(` without `expect|assert|mock\..*Called`
**Severity**: HIGH
**Auto-fix**: Add real assertions or delete empty tests

### Implementation-Coupled Tests
**Pattern**: Tests calling private methods or mocking internal classes.
**Grep**: `@VisibleForTesting|private\s+\w+.*test|test.*private`
**Severity**: HIGH
**Auto-fix**: Test public behavior, decouple from implementation

### Mock Everything
**Pattern**: All dependencies mocked, no real integration.
**Grep**: `mock|stub|spy` appearing >50% of test
**Severity**: MEDIUM
**Auto-fix**: Use real objects where possible, mock only external services

### Hard-Coded Test Data
**Pattern**: Magic numbers/strings in tests without constants or factories.
**Grep**: `assertEquals\(123|assertTrue\("hardcoded|assert.*"literal`
**Severity**: LOW
**Auto-fix**: Extract test factories or constants

## 5. Security Antipatterns

### Hardcoded Credentials
**Pattern**: Password, API key, token in source code.
**Grep**: `(password|apiKey|token|secret)\s*=\s*["\']`
**Severity**: CRITICAL
**Auto-fix**: Use environment variables, secrets manager

### SQL Injection Vulnerability
**Pattern**: String concatenation in SQL queries.
**Grep**: `query\s*=\s*["\'].*\+.*["\']|".*"\s*\+\s*\w+`
**Severity**: CRITICAL
**Auto-fix**: Use parameterized queries, prepared statements

### Insecure Randomness
**Pattern**: `Math.random()` or `new Random()` for crypto/tokens.
**Grep**: `Math\.random|new Random\(\)` in security context
**Severity**: HIGH
**Auto-fix**: Use `SecureRandom`, `crypto.getRandomValues()`, etc.

### Unvalidated Input
**Pattern**: User input used without validation/sanitization.
**Grep**: `request\.(get|param|body)` without subsequent `validate|sanitize`
**Severity**: HIGH
**Auto-fix**: Validate against whitelist, type-check, sanitize HTML

## 6. Performance Antipatterns

### N+1 Query Problem
**Pattern**: Loop fetching data inside, no batch/JOIN.
**Grep**: `for\s*\(.*\).*\{.*query|\.forEach.*db\.|while.*fetch`
**Severity**: HIGH
**Auto-fix**: Use batch queries, JOINs, or eager loading

### Unbounded Query Results
**Pattern**: Query without LIMIT, risk of loading entire table.
**Grep**: `SELECT.*FROM|query\(\)` without `LIMIT|take|first`
**Severity**: MEDIUM
**Auto-fix**: Add LIMIT, pagination, or streaming

### O(n²) Hidden in Loop
**Pattern**: Inefficient algorithm in loop (string concat, indexOf, sort).
**Grep**: `for\s*\(.*\)\s*{.*\+\s*=|\.indexOf|\.sort`
**Severity**: MEDIUM
**Auto-fix**: Use StringBuilder, hash maps, pre-sort

### Blocking in Async
**Pattern**: Synchronous blocking operation in async context.
**Grep**: `async.*await.*sleep|block\(\)|\.join\(\)`
**Severity**: HIGH
**Auto-fix**: Use async/await alternative, break into non-blocking

## 7. Naming Antipatterns

### Single-Letter Variables
**Pattern**: `var x, y, z` outside mathematical context.
**Grep**: `\bvar\s+[a-z]\b\s*=|\blet\s+[a-z]\b\s*=`
**Severity**: MEDIUM
**Auto-fix**: Use descriptive names

### Misleading Names
**Pattern**: Variable/function name contradicts implementation.
**Grep**: Manual review; function named `isValid` that mutates state
**Severity**: HIGH
**Auto-fix**: Rename to match behavior or refactor behavior

### Hungarian Notation
**Pattern**: Type prefixes: `strName`, `intCount`, `boolIsActive`.
**Grep**: `(str|int|bool|arr|obj)\w{3,}[A-Z]`
**Severity**: LOW
**Auto-fix**: Remove prefix, rely on type system

### Generic Names
**Pattern**: `data`, `value`, `temp`, `obj`, `result` as primary names.
**Grep**: `(data|value|temp|obj|result)\s*=` (context-dependent)
**Severity**: MEDIUM
**Auto-fix**: Name after semantic role

## 8. Comment Antipatterns

### Obvious Comments
**Pattern**: Comments restating code: `x++; // increment x`
**Grep**: Manual review; comment duplicates next line
**Severity**: LOW
**Auto-fix**: Delete or refactor code to be self-documenting

### Obsolete Comments
**Pattern**: Comments referencing removed/changed code.
**Grep**: Manual review; comment mentions variable no longer in scope
**Severity**: MEDIUM
**Auto-fix**: Update or delete

### TODO/FIXME Remnants
**Pattern**: Abandoned `// TODO`, `// HACK`, `// FIXME` without follow-up.
**Grep**: `// (TODO|FIXME|HACK|XXX|KLUDGE)`
**Severity**: LOW
**Auto-fix**: Create issue ticket or address immediately

### Wall-of-Comments
**Pattern**: Multi-line comment blocks for trivial code.
**Grep**: `/\*{5,}.*\*{5,}|^//.*\n//.*\n//.*` (3+ consecutive)
**Severity**: LOW
**Auto-fix**: Condense to 1-2 lines or extract to docstring

## 9. Dependency Antipatterns

### Dependency on Implementation
**Pattern**: Importing concrete class instead of interface.
**Grep**: `import.*Impl;|extends.*Impl|implements.*Impl` (context-dependent)
**Severity**: MEDIUM
**Auto-fix**: Depend on abstract interface

### Unused Imports/Requires
**Pattern**: Imported but never referenced.
**Grep**: `import \w+ from|require\(.*\)` without later usage
**Severity**: LOW
**Auto-fix**: Remove unused import

### Transitive Dependency Exposure
**Pattern**: Public API exposes library's internal types.
**Grep**: `public.*return.*InternalType|export.*Type` from external lib
**Severity**: MEDIUM
**Auto-fix**: Wrap in internal type or facade

## 10. Copy-Paste Code

### Duplicated Logic
**Pattern**: Same logic block appears 2+ times.
**Grep**: `AST similarity analysis` (heuristic: identical 5+ line blocks)
**Severity**: MEDIUM
**Auto-fix**: Extract to shared function

### Variation on Theme
**Pattern**: Similar logic with minor changes (loop bounds, variable names).
**Grep**: Similarity analysis; 80%+ text overlap with differences
**Severity**: MEDIUM
**Auto-fix**: Parameterize or use generic function

## 11. External Signal Sources

### Auggie (MCP preferred, CLI fallback)

Codebase intelligence via real-time index. See `shared/auggie-integration.md`.

Signals consumed: architecture pattern identification, dependency chain analysis, redundant layer detection, semantic relationship mapping, convention drift. Auggie contextualizes native findings (confirms whether a singleton is cargo-cult or intentional) and discovers antipatterns that grep can't find (unused abstractions in the dependency chain, layers that only forward calls).

### Factory Droids (when `droid` on PATH)

See `shared/factory-integration.md`.

Signals consumed: cyclomatic complexity, coverage quality analysis, lint/format violations, compile warnings, dependency graph issues, security scan results.

### vibe-check-mcp (when server available)

See `shared/vibe-check-integration.md`.

Signals consumed: architecture drift detection, complexity growth alerts, structural quality scoring.

---

## Usage

Use this taxonomy to:
1. **Detect patterns** in code audits (grep + manual review)
2. **Prioritize fixes** by severity (CRITICAL > HIGH > MEDIUM > LOW)
3. **Auto-fix** where possible; escalate for manual review where not
4. **Train detection** systems on these patterns
5. **Document decisions** when overriding rules

Each rule includes detection method (grep pattern or AST analysis), severity level, and suggested fix direction.
