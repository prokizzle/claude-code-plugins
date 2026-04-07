# useAsyncEffect

**Purpose:** Run async logic inside a useEffect with built-in AbortSignal for cancellation.

**Import:** `import { useAsyncEffect } from 'rooks'`

**Signature:**
```tsx
function useAsyncEffect(
  callback: (signal: AbortSignal) => Promise<void | (() => void)>,
  deps: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `(signal: AbortSignal) => Promise<void>` | Async function — receives AbortSignal for cancellation |
| deps | `DependencyList` | Re-runs when deps change |

**Returns:** `void`

**Example:**
```tsx
import { useAsyncEffect } from 'rooks'
import { useState } from 'react'

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState(null)

  useAsyncEffect(async (signal) => {
    const data = await fetchUser(userId)
    if (!signal.aborted) setUser(data)
  }, [userId])

  return user ? <div>{user.name}</div> : <span>Loading...</span>
}
```

**When to use:**
- Fetching data in a useEffect (prefer TanStack Query for complex cases)
- Any async side effect that should cancel on unmount or dep change

**Gotchas:**
- Always check `signal.aborted` before calling setState
- Does not handle loading/error state — manage those yourself or use TanStack Query
