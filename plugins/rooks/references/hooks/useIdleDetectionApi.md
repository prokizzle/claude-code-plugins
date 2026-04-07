# useIdleDetectionApi

**Purpose:** Detects when the user is idle (no keyboard/mouse activity) using the Idle Detection API with polyfill.

**Import:** `import { useIdleDetectionApi } from 'rooks'`

**Signature:**
```tsx
function useIdleDetectionApi(
  options?: { threshold?: number }
): { userState: 'active' | 'idle', screenState: 'locked' | 'unlocked' }
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| options.threshold | `number` (optional) | Idle threshold in ms |

**Returns:** `{ userState, screenState }`

**Example:**
```tsx
import { useIdleDetectionApi } from 'rooks'

function IdleDetector() {
  const { userState, screenState } = useIdleDetectionApi({ threshold: 60000 })

  return (
    <div>
      User: {userState}
      Screen: {screenState}
    </div>
  )
}
```

**When to use:**
- Auto-away status, pausing activity when idle

**Gotchas:**
- Requires `'idle-detection'` permission on Chrome. The built-in polyfill activates when the API is unavailable
