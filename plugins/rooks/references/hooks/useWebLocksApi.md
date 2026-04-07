# useWebLocksApi

**Purpose:** Acquires a Web Lock to coordinate operations across tabs or workers.

**Import:** `import { useWebLocksApi } from 'rooks'`

**Signature:**
```tsx
function useWebLocksApi(
  lockName: string,
  callback: (lock: Lock) => Promise<void>
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| lockName | `string` | Lock identifier |
| callback | `(lock: Lock) => Promise<void>` | Work to do while lock held |

**Returns:** `void`

**Example:**
```tsx
import { useWebLocksApi } from 'rooks'

function ExclusiveOperation() {
  useWebLocksApi('my-exclusive-op', async (lock) => {
    // Only one tab can run this at a time
    await doExclusiveWork()
  })

  return <div>Running exclusive operation...</div>
}
```

**When to use:**
- Cross-tab coordination, preventing concurrent operations

**Gotchas:**
- Lock is held for the duration of the async callback. Requires secure context (HTTPS)
