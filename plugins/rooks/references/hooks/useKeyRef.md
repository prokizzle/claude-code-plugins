# useKeyRef

**Purpose:** Like `useKey` but scoped to a specific DOM element — returns a callback ref.

**Import:** `import { useKeyRef } from 'rooks'`

**Signature:**
```tsx
function useKeyRef(
  keys: string | string[],
  handler: (e: KeyboardEvent) => void
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| keys | `string \| string[]` | Key names to detect |
| handler | `(e: KeyboardEvent) => void` | Called when key pressed |

**Returns:** `[ref]` — attach to element

**Example:**
```tsx
import { useKeyRef } from 'rooks'

function SubmitInput() {
  const [ref] = useKeyRef(['Enter'], () => submit())

  return <input ref={ref} placeholder="Press Enter to submit" />
}
```

**When to use:**
- Input fields where you want Enter to submit without triggering document-wide handlers

**Gotchas:**
- Listener fires only when the element or a descendant has focus
