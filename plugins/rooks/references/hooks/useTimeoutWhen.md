# useTimeoutWhen

**Purpose:** Fires a callback once after `ms` milliseconds, but only when `when` is true.

**Import:** `import { useTimeoutWhen } from 'rooks'`

**Signature:**
```tsx
function useTimeoutWhen(
  callback: () => void,
  ms: number,
  when: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Called after delay |
| ms | `number` | Delay in milliseconds |
| when | `boolean` | Only schedules when true |

**Returns:** `void`

**Example:**
```tsx
import { useTimeoutWhen } from 'rooks'
import { useState } from 'react'

function AutoDismissToast() {
  const [visible, setVisible] = useState(true)

  useTimeoutWhen(() => setVisible(false), 3000, visible)

  return visible ? <div className="toast">Message</div> : null
}
```

**When to use:**
- Auto-dismiss toasts, notifications, banners after a delay

**Gotchas:**
- If `when` becomes false before the timeout fires, the timeout is cancelled. If `when` toggles back to true, the timeout restarts
