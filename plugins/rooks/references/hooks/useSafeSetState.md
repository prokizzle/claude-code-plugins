# useSafeSetState

**Purpose:** Returns a setState wrapper that silently no-ops if the component has unmounted.

**Import:** `import { useSafeSetState } from 'rooks'`

**Signature:**
```tsx
function useSafeSetState<T>(
  initialState: T
): [T, Dispatch<SetStateAction<T>>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialState | `T` | Initial state value |

**Returns:** `[state, safeSetState]`

**Example:**
```tsx
import { useSafeSetState } from 'rooks'
import { useEffect } from 'react'

function AsyncData() {
  const [data, setData] = useSafeSetState(null)

  useEffect(() => {
    fetchData().then(result => {
      setData(result) // safe — no-ops if unmounted
    })
  }, [])

  return data ? <div>{data.name}</div> : <span>Loading...</span>
}
```

**When to use:**
- Drop-in useState replacement for components with async operations

**Gotchas:**
- Swallow-on-unmount is the right behavior for async data loading; for other cases, prefer explicit `getIsMounted()` check
