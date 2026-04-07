# useWillUnmount

**Purpose:** Runs a callback when the component unmounts (componentWillUnmount equivalent).

**Import:** `import { useWillUnmount } from 'rooks'`

**Signature:**
```tsx
function useWillUnmount(callback: () => void): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Function to run on unmount |

**Returns:** `void`

**Example:**
```tsx
import { useWillUnmount } from 'rooks'

function WebSocketConnection() {
  useWillUnmount(() => {
    connection.close()
  })

  return <div>Connected</div>
}
```

**When to use:**
- Cleanup on component unmount

**Gotchas:**
- Callback is called with the values captured at mount time — use a ref if you need latest values
