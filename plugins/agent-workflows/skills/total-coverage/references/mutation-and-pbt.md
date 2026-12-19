# Mutation Testing and Property-Based Testing

## Layer 2: Mutation Testing

Line coverage alone is a vanity metric — it tells you code was executed, not that it was tested. Mutation testing verifies test *quality* by introducing small faults ("mutants") and checking whether tests fail.

```
∀ covered line → mutation test on changed files
∀ surviving mutant → classify: equivalent | weak assertion | dead code
```

### Quick Start

```bash
# TypeScript/Vitest. Plain `stryker` on npm is the abandoned 0.x package.
npm install --save-dev @stryker-mutator/core @stryker-mutator/vitest-runner
npx stryker run --testRunner vitest

# Swift — Stryker has no Swift support (JS/.NET/Scala only); use muter
# install: brew install muter-mutation-testing/formulae/muter
muter run

# Python
mutmut run
```

### Survivor Classification

| Survivor type | Action |
|--------------|--------|
| Equivalent mutant (behavior unchanged) | Exclude that one mutant with a comment on the line above: `// Stryker disable next-line EqualityOperator: equivalent because ...`. Not `ignoreStatic`: it skips mutants that run only while a file loads, equivalent or not |
| Weak assertion (test passed but shouldn't have) | Strengthen the assertion until mutant dies |
| Dead code (no test covers this path) | Remove the code or add a test that exercises it |

### Integration with Workflow

After Step 1 (identify dead spots) and Step 2 (extract pure functions), run mutation testing on the extracted pure functions. If mutants survive:

1. The assertion is too weak → add more specific expectations
2. The function has dead branches → remove them
3. The mutant is equivalent → document and exclude

Run mutation tests on **changed files only** during PR checks. Schedule full-suite mutation runs nightly. Target a high-but-realistic mutation score (80%+) rather than 100% — mutation testing has diminishing returns above ~85%.

## Layer 3: Property-Based Testing

Example-based tests cover known cases. Property-based testing finds the unknown ones by generating random inputs and verifying invariants hold.

```
∀ pure function → define invariant properties
∀ random input (100 by default) → invariant must hold
∀ failing case → shrink to minimal counterexample
```

### When to Use

Use PBT when "expected values" are less important than *invariants*:

| Domain | Property | Framework |
|--------|----------|-----------|
| Sorting | Output preserves all elements; order relation holds | fast-check |
| Serialization | `deserialize(serialize(x)) === x` | fast-check |
| Validation | `validate(invalid) === error` for all invalid shapes | fast-check |
| State machines | Consistency after any sequence of actions | fast-check |
| Arithmetic | `add(a,b) === add(b,a)` for all a,b | fast-check |

### Quick Start (TypeScript)

```typescript
import fc from 'fast-check';

// Property: sorting preserves all elements
test('sort preserves elements', () => {
  fc.assert(
    fc.property(fc.array(fc.integer()), (arr) => {
      const sorted = [...arr].sort((a, b) => a - b);
      expect(sorted).toHaveLength(arr.length);
      expect(sorted.every((x) => arr.includes(x))).toBe(true);
    })
  );
});

// Generates 100 random arrays, finds minimal counterexample if it fails
```

### Integration with Workflow

1. Extract pure function (Step 2 from Workflow)
2. Write example-based tests for known cases
3. Add property-based tests for invariants — PBT finds edges example tests miss
4. When PBT finds a counterexample, add it as a regression example test
5. Run mutation testing on the pure function to verify test quality
