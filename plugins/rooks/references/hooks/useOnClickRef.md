# useOnClickRef

**Purpose:** Returns a callback ref that fires on click/tap.

**Import:** `import { useOnClickRef } from 'rooks'`

**Signature:**
```tsx
function useOnClickRef(
  handler: (event: MouseEvent | TouchEvent) => void
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| handler | `(event: MouseEvent \| TouchEvent) => void` | Called on click/tap |

**Returns:** `[ref]` — attach to the element

**Example:**
```tsx
import { useOnClickRef } from 'rooks'

function ClickableBox() {
  const [ref] = useOnClickRef(() => {
    console.log('Clicked!')
  })

  return <div ref={ref}>Click me</div>
}
```

**When to use:**
- When you want click handling without an onClick prop (e.g., on a third-party component that forwards refs)
