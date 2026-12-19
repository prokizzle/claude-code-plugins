---
name: total-coverage
description: "Use when a coverage gate is failing, a PR drops coverage below the ratchet, code resists testing because of hidden side effects, or you are explicitly asked to reach 100% branch coverage — treats untestable code as a design defect and layers coverage, mutation testing, property-based testing, and fuzzing. For ordinary red-green test writing, use test-driven-development instead if it is installed."
---

# Total Coverage

100% branch/line coverage is the target. Not aspirational — the goal. Untestable code is not a testing failure; it is a design failure. Fix the design, not the coverage threshold.

Coverage alone is not enough. Lines being executed doesn't mean they're correct. The full methodology layers: coverage (reach every branch) → mutation testing (verify assertions are real) → PBT (find edge cases) → bug-finding (fuzz, inject, diff). Each layer catches what the previous missed.

## Ratchet Principle

Start from where you are, never go backward.

```
∀ PR → changed lines must not reduce coverage
∀ new module → 100% target from first commit
∀ legacy module → baseline on main, ratchet up incrementally
⊥ "we'll add tests later" — later never ships
```

This turns 100% from aspirational to enforceable: gate merges on the diff, not the total. Legacy gaps shrink over time as code changes and tests get added opportunistically. New code doesn't add to the gap.

## Core Principle

```
∀ untestable branch → extract pure function
∀ unreachable line → refactor until reachable
⊥ "this can't be tested" — everything can be tested when pure
```

## Workflow

### 1. Identify dead spots

Run coverage with branch-level detail:

```bash
npx vitest run --coverage --coverage.reporter=text
```

For each uncovered branch, classify:

| Category | Action |
|----------|--------|
| Missing test case | Write the test |
| Branch in impure context | Extract to pure function, test that |
| Side-effect at call site | Lift side-effect out, test logic pure |
| Unreachable guard | Remove dead code |
| Framework glue (route handler, middleware wrapper) | Extract body to pure function, test that, leave wiring uncovered (last resort) |

### 2. Extract to pure functions

When a branch lives inside a component, server action, or API handler:

```typescript
// BEFORE — branch is inside impure context, hard to reach
async function handleCheckout(req: Request) {
  const body = await req.json()
  const { items, coupon } = body
  // ... validate, apply coupon, calculate total ...
  if (coupon && !isValidCoupon(coupon)) {
    return Response.json({ error: "Invalid coupon" }, { status: 400 })
  }
  // ...
}

// AFTER — extract pure logic
function buildCheckout(
  items: Item[],
  coupon: string | undefined,
): CheckoutResult | CouponError {
  if (coupon && !isValidCoupon(coupon)) {
    return { error: "Invalid coupon", status: 400 }
  }
  // ... pure computation ...
  return { items, total }
}

async function handleCheckout(req: Request) {
  const body = await req.json()
  const result = buildCheckout(body.items, body.coupon)
  if ("error" in result) return Response.json(result, { status: result.status })
  return Response.json(result)
}
```

`buildCheckout` is pure — every branch trivially testable. `handleCheckout` is now a thin shell; its only branches are the `"error" in result` guard (testable via the return type).

### 3. When extraction doesn't reach 100%

1. **Smaller functions.** If a branch is still unreachable, the function is too big. Split again.
2. **Eliminate dead branches.** Guards that fire on impossible states are dead code. Remove them.
3. **Push side-effects to edges.** IO, random, time, and network go to callers. The pure core has no excuse for uncovered branches.

### 4. The only acceptable gaps

These are the narrow exceptions, not excuses:

| Gap | Why acceptable |
|-----|---------------|
| Framework wiring (e.g., `export const GET = auth(get)`) | Tested indirectly via integration; the pure inner function carries 100% |
| `process.exit` / unreachable `default` in exhaustive switch | Add `assertNever()` to make intent explicit; the type system covers it |
| Third-party code paths behind opaque APIs | Mock the boundary, test every outcome your code can receive |

If a gap doesn't fit these, it's a refactor target.

Refactoring patterns that make untestable code reachable — state machines, design by contract, ports & adapters, CQRS lite: read `references/testability-patterns.md`.

## Anti-Patterns

| Anti-pattern | Fix |
|-------------|-----|
| "This hook has 15 conditionals, I can't test them all" | Extract each conditional branch into a named pure function |
| "The error handler wraps the whole thing" | Separate error-handling middleware from business logic |
| "This useEffect is too complex" | Extract the body into a pure function, test that |
| "Mocking this dependency is too hard" | The dependency is too coupled. Inject an interface. |
| "The coverage tool can't instrument this" | The file is doing too much. Split it. |
| "The state logic is spaghetti of flags and if/else" | Refactor to an XState machine — every transition becomes testable |
| "Tests break every time I change the DB schema" | Extract a port interface; test business logic against in-memory adapter |

Layer 2 (mutation testing) and Layer 3 (property-based testing) — tooling, survivor classification, workflow integration: read `references/mutation-and-pbt.md`.

Fuzzing, malicious-input testing, snapshot guards, golden master, differential testing, error injection: read `references/bug-finding.md`.

## CI Enforcement

Coverage without enforcement is documentation. Turn the ratchet into CI gates.

### Three-Tier Gate Pattern

```
PR check (fast, ~2 min)        → unit tests + branch coverage on diff + fuzz-quick (60s)
Main branch (medium, ~5 min)   → full coverage + snapshot diffs + golden masters + differential
Nightly (slow, ~15 min)        → full mutation + fuzz-deep (30min) + deep PBT (high numRuns)
```

### PR Check Script

```yaml
# .github/workflows/coverage.yml
coverage:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
      with:
        fetch-depth: 0   # the diff needs origin/main
    - run: npm ci
    - run: npx vitest run --coverage --coverage.reporter=cobertura
    - name: Check coverage on diff
      run: |
        # Fails if any changed line, or any branch on it, is uncovered
        pipx run diff-cover coverage/cobertura-coverage.xml \
          --compare-branch=origin/main --branch-coverage --fail-under=100
```

`diff-cover` is a Python tool that reads Cobertura XML or `lcov.info`, so the same gate works for other
languages. `--branch-coverage` needs a recent release (12.0.0 has it, 9.7.2 does not).

### Merge Policy

| Rule | Enforcement |
|------|------------|
| New module | 100% statements/branches/functions/lines from first commit |
| Changed lines in existing module | Must not reduce existing coverage |
| Legacy gaps | Shrink opportunistically — refactor + add tests when touching the file |
| Mutation score on changed files | ≥ 80% (or configured baseline) |

### Baseline Pattern

```bash
# On main, after first pass, then commit coverage-baseline.json:
npx vitest run --coverage --coverage.reporter=json-summary
cp coverage/coverage-summary.json coverage-baseline.json

# In CI, on PR: exits non-zero if any total drops below the baseline
npx vitest run --coverage --coverage.reporter=json-summary
jq -ne --slurpfile base coverage-baseline.json --slurpfile head coverage/coverage-summary.json '
  ["lines", "branches", "functions", "statements"]
  | all(. as $k | $head[0].total[$k].pct >= $base[0].total[$k].pct)'
```

New code must match or exceed the baseline. Legacy code stays at baseline until touched.

## Verification

After extraction:

```bash
npx vitest run --coverage --coverage.reporter=text
```

Every module should show 100/100/100/100 (statements/branches/functions/lines). Modules below 100% must have a documented reason matching one of the acceptable gaps above.

## Integration with other skills

- Use with `test-driven-development` (superpowers) for the RED-GREEN-REFACTOR cycle. Not installed: fetch it with `npx skills use obra/superpowers@test-driven-development`, or write each test first, watch it fail, then make it pass
- For property-based test generation with fast-check, `references/mutation-and-pbt.md` is enough on its own
- Pair mutation testing (Stryker) with CI enforcement to gate on test quality, not just line count

Per-language patterns (TypeScript/Vitest, Swift, Python, React Server Components): read `references/language-patterns.md`.
