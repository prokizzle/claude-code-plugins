# useOutsideClick

**Purpose:** Like `useOutsideClickRef` but takes an existing `RefObject<HTMLElement>` instead of creating one.

**Import:** `import { useOutsideClick } from 'rooks'`

**Signature:**
```tsx
function useOutsideClick(
  ref: RefObject<HTMLElement>,
  handler: (event: MouseEvent) => void,
  when?: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ref | `RefObject<HTMLElement>` | Existing ref to monitor |
| handler | `(event: MouseEvent) => void` | Called on outside click |
| when | `boolean` (optional, default `true`) | Disable listener when false |

**Returns:** `void`

**Example:**
```tsx
import { useOutsideClick, useRef } from 'rooks'
import { useRef } from 'react'

function Modal({ onClose }: { onClose: () => void }) {
  const modalRef = useRef<HTMLDivElement>(null)
  useOutsideClick(modalRef, onClose)

  return <div ref={modalRef} className="modal">...</div>
}
```

**When to use:**
- When you already have a ref on the element for other purposes

**Gotchas:**
- Ref must be attached to a DOM element before the click fires — attach before mount
