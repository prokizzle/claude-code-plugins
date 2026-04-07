# useFreshTick

**Purpose:** Like `useFreshRef` but specifically for functions — returns a stable function that always calls the latest version.

**Import:** `import { useFreshTick } from 'rooks'`

**Signature:**
```tsx
function useFreshTick<T extends (...args: unknown[]) => unknown>(
  fn: T
): (...args: Parameters<T>) => ReturnType<T>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| fn | `T` | Function to wrap |

**Returns:** Stable function that calls latest version

**Example:**
```tsx
import { useFreshTick } from 'rooks'
import { useState, useEffect } from 'react'

function Timer() {
  const [count, setCount] = useState(0)
  const tick = useFreshTick(() => setCount(c => c + 1))

  useEffect(() => {
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return <div>{count}</div>
}
```

**When to use:**
- Same as `useFreshCallback` — choose either based on preference

**Gotchas:**
- Similar to `useFreshCallback` — behavior is equivalent
