# useRefElement

**Purpose:** Bridges a callback ref with a state variable — gives you the DOM element as a state value.

**Import:** `import { useRefElement } from 'rooks'`

**Signature:**
```tsx
function useRefElement<T>(): [T | null, RefCallback<T>]
```

**Returns:** `[element, ref]`

**Example:**
```tsx
import { useRefElement } from 'rooks'
import { useEffect } from 'react'

function Canvas() {
  const [canvas, ref] = useRefElement<HTMLCanvasElement>()

  useEffect(() => {
    if (canvas) {
      const ctx = canvas.getContext('2d')
      drawOnCanvas(ctx)
    }
  }, [canvas])

  return <canvas ref={ref} />
}
```

**When to use:**
- When you need to use the DOM element in a useEffect dependency array (refs don't trigger re-runs)
