# useFreshRef

**Purpose:** Returns a ref that always holds the latest value of a variable — eliminates stale closure bugs in callbacks and intervals.

**Import:** `import { useFreshRef } from 'rooks'`

**Signature:**
```tsx
function useFreshRef<T>(value: T): MutableRefObject<T>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to keep fresh |

**Returns:** `MutableRefObject<T>` — `.current` always equals the latest `value`

**Example:**
```tsx
import { useFreshRef } from 'rooks'
import { useEffect, useState } from 'react'

function Counter({ onTick }: { onTick: (count: number) => void }) {
  const [count, setCount] = useState(0)
  const countRef = useFreshRef(count)

  useEffect(() => {
    const id = setInterval(() => {
      onTick(countRef.current) // always current count
    }, 1000)
    return () => clearInterval(id)
  }, []) // safe with empty deps

  return <button onClick={() => setCount(c => c + 1)}>{count}</button>
}
```

**When to use:**
- setInterval/setTimeout callbacks that need the latest state without re-creating the timer
- Event listeners that reference component state

**Gotchas:**
- Reading `.current` gives you the value synchronously — no re-render triggered
- This is a ref, not state — changing `.current` does NOT cause a re-render
