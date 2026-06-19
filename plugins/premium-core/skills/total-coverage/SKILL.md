---
name: total-coverage
description: 100% code coverage methodology. Untestable code is a refactor signal — extract pure functions until every branch is reachable. Use when adding features, fixing bugs, or auditing coverage.
origin: user
---

# Total Coverage

100% branch/line coverage is the target. Not aspirational — the goal. Untestable code is not a testing failure; it is a design failure. Fix the design, not the coverage threshold.

Coverage alone is not enough. Lines being executed doesn't mean they're correct. The full methodology layers: coverage (reach every branch) → mutation testing (verify assertions are real) → PBT (find edge cases) → bug-finding (fuzz, inject, diff). Each layer catches what the previous missed.

## Ranchet Principle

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

## Refactoring for Testability

Extraction is the first step. These architectural patterns make code testable by design — structure that eliminates untestable code before it's written.

### State Machines (XState v5)

Ad-hoc flag-and-if-else state logic is nearly impossible to test exhaustively. State machines make every transition a **pure function** and every state **reachable via events**.

**Before — ad-hoc state flags:**

```typescript
type Status = 'idle' | 'loading' | 'success' | 'error'
let status: Status = 'idle'
let error: string | undefined

async function submit() {
  status = 'loading'
  try {
    const result = await api.submit(data)
    if (!result.ok) { status = 'error'; error = result.message }
    else { status = 'success' }
  } catch (e) { status = 'error'; error = e.message }
}
// Untestable: state + side effects intertwined, transitions hidden in try/catch
```

**After — XState v5 machine:**

```typescript
import { createMachine, fromPromise, setup } from 'xstate';

export const submitMachine = setup({
  types: { context: {} as { error?: string }, events: {} as { type: 'SUBMIT' } | { type: 'RETRY' } },
  actors: { submit: fromPromise(async () => api.submit(data)) },
}).createMachine({
  initial: 'idle',
  states: {
    idle: { on: { SUBMIT: 'loading' } },
    loading: {
      invoke: {
        src: 'submit',
        onDone: [{ guard: ({ event }) => event.output.ok, target: 'success' }, { target: 'error' }],
        onError: { target: 'error', actions: ({ event }) => { /* context.error = event.error.message */ } },
      },
    },
    success: { on: { RETRY: 'idle' } },
    error: { on: { RETRY: 'idle' } },
  },
});
```

**Testing: every transition is synchronous and pure:**

```typescript
test('SUBMIT moves idle → loading', () => {
  const next = submitMachine.transition(submitMachine.initialState, { type: 'SUBMIT' })
  expect(next.matches('loading')).toBe(true)
})

test('success response moves loading → success', () => {
  const machine = submitMachine.provide({ actors: { submit: fromPromise(async () => ({ ok: true })) } })
  const actor = createActor(machine); actor.start()
  actor.send({ type: 'SUBMIT' })
  // await snapshot...
  expect(actor.getSnapshot().matches('success')).toBe(true)
})
```

Every state is reachable. Every transition is testable. Side effects are injected via `.provide()` — no global mocks.

### Design by Contract

Preconditions, postconditions, and invariants make functions self-validating. Contract violations surface as test failures with clear messages.

```typescript
function requires(condition: boolean, msg: string) { if (!condition) throw new Error(`Precondition: ${msg}`) }
function ensures<T>(condition: (r: T) => boolean, msg: string) { return (r: T) => { if (!condition(r)) throw new Error(`Postcondition: ${msg}`); return r } }

function transfer(from: Account, to: Account, amount: number) {
  const beforeTotal = from.balance + to.balance
  requires(amount > 0, 'amount must be positive')
  requires(from.balance >= amount, 'insufficient funds')

  const result = {
    from: { ...from, balance: from.balance - amount },
    to: { ...to, balance: to.balance + amount },
  }
  return ensures((r) => r.from.balance + r.to.balance === beforeTotal, 'total balance invariant')(result)
}
// 3 branches testable independently:
//   amount ≤ 0 → precondition fails
//   insufficient → precondition fails
//   valid → postcondition verifies invariant
```

**Type brands for compile-time + run-time contracts:**

```typescript
type Positive = number & { __brand: 'Positive' }
function asPositive(n: number): Positive { requires(n > 0, 'must be positive'); return n as Positive }
// Now transfer(from, to, amount: Positive) — type system enforces the contract
```

### Ports & Adapters

Dependencies are the #1 reason code can't be tested. Extract interfaces ("ports") and provide in-memory implementations ("adapters") for tests.

**Before — tightly coupled to DB:**

```typescript
import { db } from './dbClient'
async function placeOrder(cmd: { customerId: string }) {
  const customer = await db.customer.findById(cmd.customerId)  // must mock db everywhere
  if (!customer) throw new Error('Not found')
  return db.order.insert({ customerId: cmd.customerId })
}
```

**After — port + adapter:**

```typescript
interface CustomerRepo { findById(id: string): Promise<Customer | null> }
interface OrderRepo { insert(o: OrderInput): Promise<Order> }

async function placeOrder(cmd: { customerId: string }, customers: CustomerRepo, orders: OrderRepo) {
  const customer = await customers.findById(cmd.customerId)
  if (!customer) throw new Error('Not found')
  return orders.insert({ customerId: cmd.customerId })
}
```

**In-memory adapter for tests (no mocking library needed):**

```typescript
class InMemoryCustomerRepo implements CustomerRepo {
  constructor(private customers: Customer[]) {}
  async findById(id: string) { return this.customers.find(c => c.id === id) ?? null }
}

test('places order for existing customer', async () => {
  const customers = new InMemoryCustomerRepo([{ id: 'c1', name: 'Alice' }])
  const orders = new InMemoryOrderRepo()
  const result = await placeOrder({ customerId: 'c1' }, customers, orders)
  expect(result.customerId).toBe('c1')
  expect(orders.inserted).toHaveLength(1)  // assert on state, not mock calls
})
```

### CQRS Lite

Separate command handlers (writes) from query handlers (reads). Each is independently testable — no test fixture for the write needs to know about the read model.

```typescript
// Command handler — tests verify state changes, domain rules
class PlaceOrderHandler {
  constructor(private orders: OrderWriteRepo) {}
  async execute(cmd: PlaceOrderCommand): Promise<Order> {
    // domain rules, validation...
    return this.orders.insert(cmd)
  }
}

// Query handler — tests verify projection logic
class GetOrderSummaryHandler {
  constructor(private orders: OrderReadRepo) {}
  async execute(q: GetOrderSummaryQuery): Promise<OrderSummary> {
    return this.orders.getSummary(q.orderId)
  }
}
```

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

## Layer 2: Mutation Testing

Line coverage alone is a vanity metric — it tells you code was executed, not that it was tested. Mutation testing verifies test *quality* by introducing small faults ("mutants") and checking whether tests fail.

```
∀ covered line → mutation test on changed files
∀ surviving mutant → classify: equivalent | weak assertion | dead code
```

### Quick Start

```bash
# TypeScript/Vitest
npx stryker run

# Swift
mint run stryker

# Python
mutmut run
```

### Survivor Classification

| Survivor type | Action |
|--------------|--------|
| Equivalent mutant (behavior unchanged) | Exclude via `stryker.conf.json` `ignoreStatic` or document |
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

## Bug-Finding Layers

Coverage captures state. These techniques actively expose bugs — they break things on purpose, then verify the breakage was caught.

### Fuzzing (Coverage-Guided)

Fuzzers evolve semi-random inputs based on coverage feedback, reaching branches no human would test. Use for parsers, protocol handlers, and any code that accepts unstructured input.

```bash
# Jazzer.js (libFuzzer-based)
npx jazzer fuzzTarget --max_total_time=60

# jsfuzz (simpler, good for libraries)
npx jsfuzz fuzz-target.js
```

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

## CI Enforcement

Coverage without enforcement is documentation. Turn the ranchet into CI gates.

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
    - run: npm ci
    - run: npx vitest run --coverage --coverage.reporter=json
    - name: Check coverage on diff
      run: |
        npx coverage-diff --base origin/main --threshold 100
        # Fails if any changed line reduces coverage below 100%
```

### Merge Policy

| Rule | Enforcement |
|------|------------|
| New module | 100% statements/branches/functions/lines from first commit |
| Changed lines in existing module | Must not reduce existing coverage |
| Legacy gaps | Shrink opportunistically — refactor + add tests when touching the file |
| Mutation score on changed files | ≥ 80% (or configured baseline) |

### Baseline Pattern

```bash
# On main, after first pass:
npx vitest run --coverage --coverage.reporter=json-summary > coverage-baseline.json

# In CI, on PR:
npx coverage-diff --base origin/main --baseline coverage-baseline.json --threshold 100
```

New code must match or exceed the baseline. Legacy code stays at baseline until touched.

## Verification

After extraction:

```bash
npx vitest run --coverage --coverage.reporter=text
```

Every module should show 100/100/100/100 (statements/branches/functions/lines). Modules below 100% must have a documented reason matching one of the acceptable gaps above.

## Integration with other skills

- Use with `tdd-workflow` for the RED-GREEN-REFACTOR cycle
- Use with `npx skills use obra/superpowers@test-driven-development` for the discipline layer
- Use with `coverage` for initial gap analysis before applying this skill
- Use with `vitest-testing-patterns` for property-based test generation (fast-check integration)
- Pair mutation testing (Stryker) with CI enforcement to gate on test quality, not just line count

## Language-Specific Patterns

### TypeScript/Vitest

```typescript
// Pure function extraction pattern
export function validateEmail(email: string): string | null {
  if (!email.includes("@")) return "Missing @"
  if (email.length > 254) return "Too long"
  return null // valid
}
// 100% branch coverage: test "", "a@b", "a".repeat(255), valid email
```

### Swift

```swift
// Extract pure functions from SwiftUI views
func formattedPrice(_ cents: Int) -> String {
    let dollars = Double(cents) / 100.0
    return String(format: "$%.2f", dollars)
}
// Test: 0 → "$0.00", 199 → "$1.99", -50 → "-$0.50"
```

### Python

```python
# Extract pure functions from Django views
def calculate_discount(subtotal: Decimal, coupon: Coupon | None) -> Decimal:
    if coupon is None:
        return Decimal("0")
    if coupon.is_expired():
        return Decimal("0")
    return subtotal * coupon.rate
# 4 branches, all testable independently
```

### React Server Components

RSC files mix data fetching, auth, and rendering. Extract pure logic; keep the RSC file thin.

```typescript
// BEFORE — logic entangled with framework
async function Dashboard({ userId }: { userId: string }) {
  const user = await db.user.findUnique({ where: { id: userId } })
  if (!user) return <NotFound />
  const plan = user.subscription?.plan ?? 'free'
  const features = FEATURES[plan]
  if (!features) return <Error message="Unknown plan" />
  // ... render ...
}

// AFTER — extract pure decision logic
type PlanFeatures = Record<string, Feature[]>

function resolvePlan(user: User | null): PlanFeatures | 'not_found' | 'unknown_plan' {
  if (!user) return 'not_found'
  const plan = user.subscription?.plan ?? 'free'
  const features = FEATURES[plan]
  if (!features) return 'unknown_plan'
  return features
}
// 4 branches, all testable independently

async function Dashboard({ userId }: { userId: string }) {
  const user = await db.user.findUnique({ where: { id: userId } })
  const result = resolvePlan(user)
  if (result === 'not_found') return <NotFound />
  if (result === 'unknown_plan') return <Error message="Unknown plan" />
  // ... render with result ...
}
```

### SwiftUI Views

SwiftUI view bodies are declarative — extract state logic, formatters, and validators into pure functions.

```swift
// BEFORE — logic inside view body
struct CheckoutView: View {
    @State private var coupon: String = ""
    
    var body: some View {
        let isValid = !coupon.isEmpty && coupon.count <= 20
        let discount = isValid ? calculateDiscount(coupon) : 0
        // ... render ...
    }
}

// AFTER — extract pure logic
enum CouponValidation {
    case valid(discount: Decimal)
    case empty
    case tooLong
}

func validateAndApplyCoupon(_ code: String) -> CouponValidation {
    if code.isEmpty { return .empty }
    if code.count > 20 { return .tooLong }
    return .valid(discount: calculateDiscount(code))
}
// 3 branches, all testable independently

struct CheckoutView: View {
    @State private var coupon: String = ""
    var body: some View {
        let validation = validateAndApplyCoupon(coupon)
        // ... render based on validation ...
    }
}
```

### Serverless Functions

Handlers mix parsing, auth, and business logic. Thin handler pattern: every function is pure except the handler shell.

```typescript
// AFTER — handler as thin shell, pure logic extracted
interface CheckoutCommand { items: Item[]; coupon?: string }
type CheckoutResult = { success: true; total: number } | { success: false; error: string; status: number }

function parseCheckoutCommand(body: unknown): CheckoutCommand | null {
  if (!body || typeof body !== 'object') return null
  const { items, coupon } = body as Record<string, unknown>
  if (!Array.isArray(items)) return null
  return { items: items as Item[], coupon: coupon as string | undefined }
}

function executeCheckout(cmd: CheckoutCommand): CheckoutResult {
  if (cmd.coupon && !isValidCoupon(cmd.coupon)) {
    return { success: false, error: 'Invalid coupon', status: 400 }
  }
  const total = cmd.items.reduce((sum, item) => sum + item.price, 0)
  return { success: true, total }
}

export async function POST(req: Request) {
  const cmd = parseCheckoutCommand(await req.json())
  if (!cmd) return Response.json({ error: 'Invalid request' }, { status: 400 })
  const result = executeCheckout(cmd)
  if (!result.success) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ total: result.total })
}
// parseCheckoutCommand: 4 branches
// executeCheckout: 2 branches
// POST handler: 2 branches (the thin shell)
// All pure functions at 100%; handler shell tests via integration
```

---

**Rule**: If you think a branch can't be tested, extract one more function. Then test it.
