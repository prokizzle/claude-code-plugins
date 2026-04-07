# useLockBodyScroll

**Purpose:** Prevents body scroll while `isLocked` is true — for modals, drawers, bottom sheets.

**Import:** `import { useLockBodyScroll } from 'rooks'`

**Signature:**
```tsx
function useLockBodyScroll(isLocked: boolean): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| isLocked | `boolean` | Lock scroll when true |

**Returns:** `void`

**Example:**
```tsx
import { useLockBodyScroll } from 'rooks'
import { useState } from 'react'

function Modal() {
  const [isOpen, setIsOpen] = useState(false)

  useLockBodyScroll(isOpen)

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open Modal</button>
      {isOpen && (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div className="modal">Content</div>
        </div>
      )}
    </>
  )
}
```

**When to use:**
- Modals, drawers, bottom sheets that should prevent background scroll

**Gotchas:**
- Sets `document.body.style.overflow = 'hidden'`. On iOS Safari, this may not fully prevent scroll — use with a `-webkit-overflow-scrolling` workaround for full iOS support
