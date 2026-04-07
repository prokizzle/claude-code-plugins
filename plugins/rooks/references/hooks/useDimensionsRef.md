# useDimensionsRef

**Purpose:** Returns a callback ref and the DOMRect of the attached element, updating on resize.

**Import:** `import { useDimensionsRef } from 'rooks'`

**Signature:**
```tsx
function useDimensionsRef(): [DOMRect | undefined, RefCallback<HTMLElement>]
```

**Returns:** `[dimensions, ref]` — dimensions is DOMRect with width, height, top, left, right, bottom

**Example:**
```tsx
import { useDimensionsRef } from 'rooks'

function MeasuredBox() {
  const [dims, ref] = useDimensionsRef()

  return (
    <div ref={ref}>
      Width: {dims?.width}px, Height: {dims?.height}px
    </div>
  )
}
```

**When to use:**
- Measuring element dimensions for positioning, tooltips, etc.

**Gotchas:**
- Uses ResizeObserver internally — returns undefined until element mounts
