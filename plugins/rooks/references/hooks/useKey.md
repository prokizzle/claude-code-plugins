# useKey

**Purpose:** Attaches a keypress/keydown/keyup handler for specific keys at the document level.

**Import:** `import { useKey } from 'rooks'`

**Signature:**
```tsx
function useKey(
  keys: string | string[],
  handler: (event: KeyboardEvent) => void,
  options?: {
    when?: boolean
    eventTypes?: Array<'keydown' | 'keypress' | 'keyup'>
    target?: RefObject<HTMLElement> | HTMLElement | null
  }
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| keys | `string \| string[]` | Key names (`'Escape'`, `'Enter'`, `'ArrowUp'`, etc.) |
| handler | `(event: KeyboardEvent) => void` | Called when key is pressed |
| options.when | `boolean` | Disable listener when false |
| options.eventTypes | `string[]` | Default: `['keydown']` |
| options.target | `RefObject` | Scope to element (default: document) |

**Returns:** `void`

**Example:**
```tsx
import { useKey } from 'rooks'

function Modal({ onClose }: { onClose: () => void }) {
  useKey(['Escape'], onClose, { when: true })
  return <div className="modal">...</div>
}
```

**When to use:**
- Keyboard accessibility — close on Escape, submit on Enter
- Global keyboard shortcuts

**Gotchas:**
- Key names follow the `KeyboardEvent.key` spec (e.g., `'Escape'` not `'esc'`, `'ArrowUp'` not `'up'`)
- Use `options.when` to disable in text inputs to avoid conflicts
