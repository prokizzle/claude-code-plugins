# useBroadcastChannel

**Purpose:** Creates a BroadcastChannel for real-time cross-tab/window communication.

**Import:** `import { useBroadcastChannel } from 'rooks'`

**Signature:**
```tsx
function useBroadcastChannel(
  channelName: string
): {
  postMessage: (message: unknown) => void
  lastMessage: MessageEvent | null
  error: Event | null
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| channelName | `string` | Channel identifier |

**Returns:** `{ postMessage, lastMessage, error }`

**Example:**
```tsx
import { useBroadcastChannel } from 'rooks'
import { useEffect } from 'react'

function CrossTabSync() {
  const { postMessage, lastMessage } = useBroadcastChannel('app-sync')

  useEffect(() => {
    if (lastMessage?.data.type === 'logout') {
      signOut()
    }
  }, [lastMessage])

  return <button onClick={() => postMessage({ type: 'logout' })}>
    Logout all tabs
  </button>
}
```

**When to use:**
- Cross-tab synchronization, multi-window coordination

**Gotchas:**
- Does NOT fire in the same tab that sent the message — only other tabs/windows
