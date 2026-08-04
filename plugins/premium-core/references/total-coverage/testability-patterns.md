# Refactoring for Testability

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
import { createActor, fromPromise, setup } from 'xstate';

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
  // v5 removed `machine.initialState`, and `machine.transition()` now needs an
  // actorScope — drive the machine through an actor instead.
  const actor = createActor(submitMachine).start()
  actor.send({ type: 'SUBMIT' })
  expect(actor.getSnapshot().matches('loading')).toBe(true)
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
