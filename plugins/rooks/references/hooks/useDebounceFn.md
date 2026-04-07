# useDebounceFn

**Purpose:** Returns a debounced version of a function that can be called imperatively with arguments.

**Import:** `import { useDebounceFn } from 'rooks'`

**Signature:**
```tsx
function useDebounceFn<A extends unknown[], R>(
  fn: (...args: A) => R,
  wait: number
): (...args: A) => void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| fn | `(...args: A) => R` | The function to debounce |
| wait | `number` | Milliseconds to delay |

**Returns:** A debounced version of `fn` — same argument signature, returns void

**Example:**
```tsx
import { useDebounceFn } from 'rooks'

function SearchInput() {
  const debouncedSearch = useDebounceFn((term: string) => {
    searchAPI(term)
  }, 400)

  return (
    <input
      onChange={e => debouncedSearch(e.target.value)}
      placeholder="Search..."
    />
  )
}
```

**When to use:**
- When you need to pass a debounced function as an event handler prop
- When the debounced function takes arguments (unlike `useDebounce`)
- Debouncing form field `onChange` handlers

**Gotchas:**
- The returned function reference is stable across renders — safe to pass as a prop without useMemo
- Does not return the wrapped function's return value (returns void)
