# useForkRef

**Purpose:** Combines exactly two refs (either RefObject or callback refs) into a single callback ref.

**Import:** `import { useForkRef } from 'rooks'`

**Signature:**
```tsx
function useForkRef<T>(refA: Ref<T>, refB: Ref<T>): RefCallback<T>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| refA | `Ref<T>` | First ref |
| refB | `Ref<T>` | Second ref |

**Returns:** Combined callback ref

**Example:**
```tsx
import { useForkRef, forwardRef } from 'rooks'
import { forwardRef, useRef } from 'react'

const Input = forwardRef((props, forwardedRef) => {
  const localRef = useRef<HTMLInputElement>(null)
  const ref = useForkRef(forwardedRef, localRef)

  return <input ref={ref} {...props} />
})
```

**When to use:**
- When implementing a component that accepts a forwarded ref AND needs its own local ref

**Gotchas:**
- Both refs will point to the same element
