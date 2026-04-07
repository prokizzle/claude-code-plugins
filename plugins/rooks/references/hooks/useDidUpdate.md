# useDidUpdate

**Purpose:** Runs a callback on updates (skips first render — componentDidUpdate equivalent).

**Import:** `import { useDidUpdate } from 'rooks'`

**Signature:**
```tsx
function useDidUpdate(
  callback: () => void,
  deps?: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Function to run on update |
| deps | `DependencyList` (optional) | Dependencies |

**Returns:** `void`

**Example:**
```tsx
import { useDidUpdate } from 'rooks'
import { useState } from 'react'

function Counter() {
  const [count, setCount] = useState(0)

  useDidUpdate(() => {
    console.log(`Count changed to ${count}`)
  }, [count])

  return <button onClick={() => setCount(c => c + 1)}>{count}</button>
}
```

**When to use:**
- Effects that should skip the initial mount

**Gotchas:**
- Does NOT run on mount — use `useEffect` if you need both mount and update
