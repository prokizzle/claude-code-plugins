# useMouse

**Purpose:** Tracks the current mouse position relative to the viewport.

**Import:** `import { useMouse } from 'rooks'`

**Signature:**
```tsx
function useMouse(): { x: number | null, y: number | null }
```

**Returns:** `{ x, y }` — mouse position, null until first mousemove

**Example:**
```tsx
import { useMouse } from 'rooks'

function MouseFollower() {
  const { x, y } = useMouse()

  return x !== null ? (
    <div style={{ position: 'fixed', left: x, top: y }}>
      ○
    </div>
  ) : null
}
```

**When to use:**
- Custom cursors, drag interactions, mouse-follow effects

**Gotchas:**
- Returns `null` until first mousemove — guard before use. Fires on every mousemove; throttle for expensive consumers
