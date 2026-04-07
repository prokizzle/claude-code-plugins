# useCounter

**Purpose:** Manages a numeric counter with increment, decrement, and reset methods.

**Import:** `import { useCounter } from 'rooks'`

**Signature:**
```tsx
function useCounter(
  initialValue?: number
): [number, UseCounterControls]

interface UseCounterControls {
  increment: () => void
  decrement: () => void
  incrementBy: (amount: number) => void
  decrementBy: (amount: number) => void
  reset: () => void
  setValue: Dispatch<SetStateAction<number>>
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `number` (optional, default 0) | Starting value |

**Returns:** `[count, controls]`

**Example:**
```tsx
import { useCounter } from 'rooks'

function StepCounter() {
  const [count, { increment, decrement, reset }] = useCounter(0)
  return (
    <div>
      <button onClick={decrement}>−</button>
      <span>{count}</span>
      <button onClick={increment}>+</button>
      <button onClick={reset}>Reset</button>
    </div>
  )
}
```

**When to use:**
- Pagination, step wizards, quantity selectors
- Any numeric state that needs simple increment/decrement controls

**Gotchas:**
- No min/max clamping built in — add your own guard in the onClick if needed
