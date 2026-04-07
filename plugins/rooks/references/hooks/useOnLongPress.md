# useOnLongPress

**Purpose:** Fires a callback after a press (mouse or touch) is held for a duration.

**Import:** `import { useOnLongPress } from 'rooks'`

**Signature:**
```tsx
function useOnLongPress(
  ref: RefObject<HTMLElement>,
  handler: () => void,
  options?: { delay?: number }
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ref | `RefObject<HTMLElement>` | Element to monitor |
| handler | `() => void` | Called after press duration |
| options.delay | `number` (optional) | Delay in ms, default 300 |

**Returns:** `void`

**Example:**
```tsx
import { useOnLongPress } from 'rooks'
import { useRef } from 'react'

function DeleteButton() {
  const ref = useRef<HTMLButtonElement>(null)
  useOnLongPress(ref, () => deleteItem(), { delay: 500 })

  return <button ref={ref}>Hold to delete</button>
}
```

**When to use:**
- Mobile long-press context menus, hold-to-delete patterns

**Gotchas:**
- Default delay is 300ms. Fires on both mouse and touch events
