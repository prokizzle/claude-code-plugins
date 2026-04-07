# useOnline

**Purpose:** Returns `true` when the browser has network connectivity, `false` when offline.

**Import:** `import { useOnline } from 'rooks'`

**Signature:**
```tsx
function useOnline(): boolean
```

**Returns:** `boolean`

**Example:**
```tsx
import { useOnline } from 'rooks'

function NetworkStatus() {
  const isOnline = useOnline()

  return (
    <div style={{ color: isOnline ? 'green' : 'red' }}>
      {isOnline ? 'Online' : 'Offline'}
    </div>
  )
}
```

**When to use:**
- Showing network status, queuing offline actions

**Gotchas:**
- Listens to `online`/`offline` window events. SSR returns `true` (assume online). Does not test actual internet connectivity — only reports browser network status
