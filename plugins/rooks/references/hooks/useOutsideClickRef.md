# useOutsideClickRef

**Purpose:** Returns a callback ref that fires a handler whenever the user clicks outside the attached element.

**Import:** `import { useOutsideClickRef } from 'rooks'`

**Signature:**
```tsx
function useOutsideClickRef(
  handler: (event: MouseEvent) => void,
  when?: boolean
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| handler | `(event: MouseEvent) => void` | Called on outside click |
| when | `boolean` (optional, default `true`) | Disable listener when false |

**Returns:** `[ref]` — attach to the element to monitor

**Example:**
```tsx
import { useOutsideClickRef } from 'rooks'

function Dropdown({ onClose }: { onClose: () => void }) {
  const [ref] = useOutsideClickRef(onClose)
  return <div ref={ref} className="dropdown">...</div>
}
```

**When to use:**
- Dismissing dropdowns, modals, tooltips, popovers on outside click
- Any "click away to close" interaction

**Gotchas:**
- Uses a callback ref (not `useRef`) — works with conditional rendering
- Pass `when={isOpen}` to only listen when the element is visible, saving event listener overhead
- Does not fire on right-click (mousedown with button !== 0)
