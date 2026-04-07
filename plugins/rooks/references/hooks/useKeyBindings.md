# useKeyBindings

**Purpose:** Bind multiple key → callback pairs in a single call.

**Import:** `import { useKeyBindings } from 'rooks'`

**Signature:**
```tsx
function useKeyBindings(bindings: Record<string, () => void>): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| bindings | `Record<string, () => void>` | Key → callback map |

**Returns:** `void`

**Example:**
```tsx
import { useKeyBindings } from 'rooks'

function Editor() {
  useKeyBindings({
    'Escape': () => closeModal(),
    'Enter': () => submit(),
    'ArrowDown': () => nextItem(),
    'ArrowUp': () => prevItem()
  })

  return <textarea />
}
```

**When to use:**
- Multiple keyboard shortcuts in one component

**Gotchas:**
- Calls matching handler for any key in the map on keydown — all listeners are document-level
