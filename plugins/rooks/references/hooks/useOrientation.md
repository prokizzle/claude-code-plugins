# useOrientation

**Purpose:** Returns the current screen orientation type and angle, updating on orientation change.

**Import:** `import { useOrientation } from 'rooks'`

**Signature:**
```tsx
function useOrientation(): { type: OrientationType, angle: number } | null
```

**Returns:** `{ type, angle }` or null on SSR

**Example:**
```tsx
import { useOrientation } from 'rooks'

function OrientationDisplay() {
  const orientation = useOrientation()

  return orientation ? (
    <div>
      Orientation: {orientation.type} ({orientation.angle}°)
    </div>
  ) : null
}
```

**When to use:**
- Adjusting layout for portrait vs landscape in PWAs/mobile web
