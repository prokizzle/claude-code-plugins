# useKeys

**Purpose:** Fires a callback only when ALL specified keys are pressed simultaneously.

**Import:** `import { useKeys } from 'rooks'`

**Signature:**
```tsx
function useKeys(
  keys: string[],
  handler: (e: KeyboardEvent) => void
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| keys | `string[]` | Key names to detect together |
| handler | `(e: KeyboardEvent) => void` | Called when all keys pressed |

**Returns:** `void`

**Example:**
```tsx
import { useKeys } from 'rooks'

function Editor() {
  useKeys(['Control', 's'], (e) => {
    e.preventDefault()
    save()
  })

  return <textarea />
}
```

**When to use:**
- Key combinations like Ctrl+S, Ctrl+K, etc.

**Gotchas:**
- Key names are case-sensitive (`'Control'` not `'ctrl'`)
