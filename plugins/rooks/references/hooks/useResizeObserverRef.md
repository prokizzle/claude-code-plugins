# useResizeObserverRef

**Purpose:** Returns a callback ref that fires a callback whenever the element's size changes using ResizeObserver.

**Import:** `import { useResizeObserverRef } from 'rooks'`

**Signature:**
```tsx
function useResizeObserverRef(
  callback: ResizeObserverCallback,
  options?: ResizeObserverOptions
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `ResizeObserverCallback` | Called on resize |
| options | `ResizeObserverOptions` (optional) | box option |

**Returns:** `[ref]`

**Example:**
```tsx
import { useResizeObserverRef } from 'rooks'
import { useState } from 'react'

function ResponsiveChart() {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })

  const [ref] = useResizeObserverRef((entries) => {
    const { width, height } = entries[0].contentRect
    setDimensions({ width, height })
  })

  return (
    <div ref={ref}>
      <Chart width={dimensions.width} height={dimensions.height} />
    </div>
  )
}
```

**When to use:**
- Responsive charts, text truncation detection, adaptive layouts

**Gotchas:**
- ResizeObserver fires on mount with the initial size — handle the first call gracefully
