# useVibrate

**Purpose:** Triggers the device vibration API with a pattern.

**Import:** `import { useVibrate } from 'rooks'`

**Signature:**
```tsx
function useVibrate(
  pattern: number | number[],
  isVibrating: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| pattern | `number \| number[]` | Vibration pattern in ms |
| isVibrating | `boolean` | Vibrate when true |

**Returns:** `void`

**Example:**
```tsx
import { useVibrate } from 'rooks'
import { useState } from 'react'

function HapticFeedback() {
  const [vibrate, setVibrate] = useState(false)
  useVibrate([200, 100, 200], vibrate)

  return (
    <button
      onMouseDown={() => setVibrate(true)}
      onMouseUp={() => setVibrate(false)}
    >
      Hold to vibrate
    </button>
  )
}
```

**When to use:**
- Haptic feedback on mobile

**Gotchas:**
- No-ops silently on desktop and iOS (vibration not supported)
