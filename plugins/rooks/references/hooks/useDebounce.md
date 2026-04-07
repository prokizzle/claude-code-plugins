# useDebounce

**Purpose:** Runs a callback after a specified wait period, resetting the timer on every dependency change.

**Import:** `import { useDebounce } from 'rooks'`

**Signature:**
```tsx
function useDebounce(
  callback: () => void,
  wait: number,
  deps: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Function to call after the wait period |
| wait | `number` | Milliseconds to wait before calling callback |
| deps | `DependencyList` | Re-debounces when any dep changes |

**Returns:** `void`

**Example:**
```tsx
import { useDebounce } from 'rooks'
import { useState } from 'react'

function SearchInput() {
  const [query, setQuery] = useState('')

  useDebounce(() => {
    if (query) fetchSearchResults(query)
  }, 500, [query])

  return <input value={query} onChange={e => setQuery(e.target.value)} />
}
```

**When to use:**
- Delaying an API call until the user stops typing
- Debouncing any side effect that depends on rapidly changing state
- When you don't need the debounced function reference (use `useDebounceFn` if you do)

**Gotchas:**
- The callback must be stable or wrapped in useCallback if it closes over external values not in deps
- Runs immediately on mount if deps are already set — add a `useDidMount` gate if needed
