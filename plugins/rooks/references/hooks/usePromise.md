# usePromise

**Purpose:** Wraps a promise factory with loading/error/result state.

**Import:** `import { usePromise } from 'rooks'`

**Signature:**
```tsx
function usePromise<T>(
  promiseFn: () => Promise<T>,
  defaultValue: T
): { result: T, loading: boolean, error: Error | null }
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| promiseFn | `() => Promise<T>` | Function that returns a promise |
| defaultValue | `T` | Default value while loading |

**Returns:** `{ result, loading, error }`

**Example:**
```tsx
import { usePromise } from 'rooks'

function UserProfile() {
  const { result: user, loading, error } = usePromise(
    () => fetchUser(),
    null
  )

  if (loading) return <span>Loading...</span>
  if (error) return <span>Error: {error.message}</span>
  return <div>{user?.name}</div>
}
```

**When to use:**
- Simple async data loading without a full data-fetching library

**Gotchas:**
- Re-runs whenever the component mounts; does not re-run on dependency change — use TanStack Query for that
