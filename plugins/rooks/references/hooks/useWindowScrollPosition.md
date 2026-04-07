# useWindowScrollPosition

**Purpose:** Returns `{ scrollX, scrollY }` — current window scroll position, updates on scroll.

**Import:** `import { useWindowScrollPosition } from 'rooks'`

**Signature:**
```tsx
function useWindowScrollPosition(): { scrollX: number, scrollY: number }
```

**Returns:** `{ scrollX, scrollY }`

**Example:**
```tsx
import { useWindowScrollPosition } from 'rooks'

function ScrollIndicator() {
  const { scrollY } = useWindowScrollPosition()

  return <div>Scrolled: {scrollY}px</div>
}
```

**When to use:**
- Scroll position tracking, parallax effects

**Gotchas:**
- Updates on every scroll frame — wrap consumer logic with `useThrottle` for expensive operations. Returns `{ scrollX: 0, scrollY: 0 }` on SSR
