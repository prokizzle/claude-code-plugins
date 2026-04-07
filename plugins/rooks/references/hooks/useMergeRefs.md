# useMergeRefs

**Purpose:** Merges any number of refs into a single callback ref (generalization of `useForkRef`).

**Import:** `import { useMergeRefs } from 'rooks'`

**Signature:**
```tsx
function useMergeRefs<T>(...refs: Array<Ref<T>>): RefCallback<T>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ...refs | `Array<Ref<T>>` | Refs to merge |

**Returns:** Combined callback ref

**Example:**
```tsx
import { useMergeRefs } from 'rooks'
import { useRef } from 'react'

function MeasuredInput({ forwardedRef }) {
  const measureRef = useRef<HTMLInputElement>(null)
  const focusRef = useRef<HTMLInputElement>(null)
  const ref = useMergeRefs(forwardedRef, measureRef, focusRef)

  return <input ref={ref} />
}
```

**When to use:**
- When 3+ refs need to point to the same DOM element
