# Bug-Finding Layers

## Bug-Finding Layers

Coverage captures state. These techniques actively expose bugs — they break things on purpose, then verify the breakage was caught.

### Fuzzing (Coverage-Guided)

Fuzzers evolve semi-random inputs based on coverage feedback, reaching branches no human would test. Use for parsers, protocol handlers, and any code that accepts unstructured input.

```bash
# Jazzer.js (libFuzzer-based). The npm package is @jazzer.js/core; plain `jazzer` is unrelated.
npm install --save-dev @jazzer.js/core
mkdir -p corpus
npx jazzer fuzzTarget corpus -- -max_total_time=60   # libFuzzer options go after --, with one dash

# jsfuzz (simpler, good for libraries)
npx jsfuzz fuzz-target.js
```

Jazzer.js loads JavaScript. Compile a TypeScript target first (for example with `npx tsc`) and pass the path of the compiled file.

**Harness pattern:**

```typescript
// fuzzTarget.ts — exercise your parser with random inputs
import { parseUserPayload } from '../parseUserPayload';

export function fuzz(data: Buffer) {
  const input = data.toString('utf8');
  try {
    parseUserPayload(input);
  } catch (e) {
    if (!(e instanceof SyntaxError)) throw e; // let unexpected crashes propagate
  }
}
```

**Store crashes as repro tests:**

```typescript
test('reproduces fuzzer crash: empty array key', () => {
  expect(() => parseUserPayload('{"": []}')).toThrow(SyntaxError);
});
```

### Malicious-Input Testing

PBT with attack-pattern arbitraries. Complement normal fast-check tests with inputs designed to break things.

```typescript
import fc from 'fast-check';

const maliciousString = fc.oneof(
  fc.string(),
  fc.constantFrom(
    "' OR 1=1 --",                              // SQL injection
    "<script>alert(1)</script>",                 // XSS
    "../../../../../etc/passwd",                 // Path traversal
    '{"$where": "this.password.length > 0"}',   // NoSQL injection
  )
);

test('sanitizeInput never throws on malicious payloads', () => {
  fc.assert(
    fc.property(maliciousString, (input) => {
      expect(() => sanitizeInput(input)).not.toThrow();
    })
  );
});
```

### Snapshot as Bug Guard

Snapshots are not "capture and forget." Treat every snapshot diff as a potential bug.

```
∀ snapshot change → review diff as code
⊥ auto-update snapshots in CI — must fail on mismatch
```

Best for: API response shapes, serialized configs, generated SQL/NoSQL queries, error payloads. One behavior per snapshot — focused, meaningful diffs.

### Golden Master for Legacy Code

When tests don't exist and requirements are ambiguous, freeze current behavior as a golden artifact. Refactor aggressively — any deviation is either a bug fix (update golden) or regression (fix code).

```typescript
import golden from './fixtures/invoice-golden.json';

test('legacy invoice matches golden master', () => {
  const result = calculateInvoice(golden.input);
  expect(result).toEqual(golden.output);
});
// 1. Record I/O from production
// 2. Refactor
// 3. Mismatch → bug fix or regression — decide consciously
```

### Differential Testing

Feed same inputs to two implementations. If they differ, at least one is wrong. Best during migrations and rewrites.

```typescript
import { parseV1 } from '../parsers/v1';
import { parseV2 } from '../parsers/v2';

test('parseV2 matches parseV1 behavior', () => {
  fc.assert(
    fc.property(fc.string(), (input) => {
      expect(parseV2(input)).toEqual(parseV1(input));
    }),
    { numRuns: 500 }
  );
});
```

### Error Injection (Mini Chaos)

Systematically test failure paths. For every dependency, test what happens when it fails.

```typescript
test('handles downstream timeout', async () => {
  vi.spyOn(paymentsClient, 'charge').mockRejectedValueOnce(new Error('ETIMEDOUT'));
  await expect(checkout(cart)).resolves.toEqual({ success: false, error: 'temporary-unavailable' });
});

test('handles malformed response', async () => {
  vi.spyOn(api, 'get').mockResolvedValueOnce({ data: 'not-json' });
  await expect(fetchUser(1)).resolves.toEqual({ user: null, error: 'invalid-response' });
});

test('handles partial success', async () => {
  vi.spyOn(batch, 'process').mockResolvedValueOnce([
    { status: 'fulfilled', value: { id: 1 } },
    { status: 'rejected', reason: new Error('item 2 failed') },
  ]);
  const result = await processBatch([1, 2]);
  expect(result.failed).toHaveLength(1);
});
```
