# useOnWindowResize

**Purpose:** Calls a handler whenever the window is resized.

**Import:** `import { useOnWindowResize } from 'rooks'`

**Signature:**
```tsx
function useOnWindowResize(handler: (event: UIEvent) => void): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| handler | `(event: UIEvent) => void` | Called on resize |

**Returns:** `void`

**Example:**
```tsx
import { useOnWindowResize } from 'rooks'
import { useState } from 'react'

function ResponsiveLayout() {
  const [width, setWidth] = useState(window.innerWidth)

  useOnWindowResize(() => setWidth(window.innerWidth))

  return <div>Window width: {width}px</div>
}
```

**When to use:**
- Updating layout calculations, chart resizing

**Gotchas:**
- Fires rapidly during drag-resize — consider wrapping handler with `useThrottle` or `useDebounceFn`
