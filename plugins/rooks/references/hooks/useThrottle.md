# useThrottle

**Purpose:** Returns a throttled copy of a value that updates at most once per interval.

**Import:** `import { useThrottle } from 'rooks'`

**Signature:**
```tsx
function useThrottle<T>(value: T, ms: number): T
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to throttle |
| ms | `number` | Minimum milliseconds between updates |

**Returns:** `T` — the throttled value

**Example:**
```tsx
import { useThrottle } from 'rooks'
import { useState } from 'react'

function ScrollTracker() {
  const [scrollY, setScrollY] = useState(0)
  const throttledScrollY = useThrottle(scrollY, 100)

  useOnWindowScroll(() => setScrollY(window.scrollY))

  return <div>Scroll position: {throttledScrollY}px</div>
}
```

**When to use:**
- Limiting re-renders triggered by high-frequency events (scroll, mousemove, resize)
- When you want the value to update continuously but at a controlled rate

**Gotchas:**
- Use `useDebounceFn` for one-shot events (button clicks, form submits) — throttle is for continuous streams
- The first update passes through immediately; subsequent updates are limited by `ms`
