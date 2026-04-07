# useDebouncedValue

**Purpose:** Returns a debounced copy of a value that only updates after a quiet period.

**Import:** `import { useDebouncedValue } from 'rooks'`

**Signature:**
```tsx
function useDebouncedValue<T>(value: T, wait: number): [T]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to debounce |
| wait | `number` | Milliseconds to wait before updating the debounced value |

**Returns:** `[T]` — tuple containing the debounced value

**Example:**
```tsx
import { useDebouncedValue } from 'rooks'
import { useState, useEffect } from 'react'

function Search() {
  const [query, setQuery] = useState('')
  const [debouncedQuery] = useDebouncedValue(query, 300)

  useEffect(() => {
    if (debouncedQuery) searchAPI(debouncedQuery)
  }, [debouncedQuery])

  return <input value={query} onChange={e => setQuery(e.target.value)} />
}
```

**When to use:**
- Passing a debounced value to a React Query / SWR query key
- Any scenario where you need the debounced value reactively rather than in a callback

**Gotchas:**
- Prefer this over `useDebounce` when passing the debounced value to TanStack Query's `queryKey`
- The returned value is the previous value until the wait expires — handle loading states accordingly
