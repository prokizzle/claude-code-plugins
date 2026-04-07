# useToggle

**Purpose:** Toggles between two values (default true/false) with a single function call.

**Import:** `import { useToggle } from 'rooks'`

**Signature:**
```tsx
function useToggle<T = boolean>(
  initialValue?: T,
  alternateValue?: T
): [T, () => void]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `T` (optional, default `false`) | Starting value |
| alternateValue | `T` (optional, default `true`) | Value to toggle to |

**Returns:** `[value, toggle]`

**Example:**
```tsx
import { useToggle } from 'rooks'

function Modal() {
  const [isOpen, toggleOpen] = useToggle(false)
  return (
    <>
      <button onClick={toggleOpen}>Toggle modal</button>
      {isOpen && <div className="modal">...</div>}
    </>
  )
}
```

**When to use:**
- Modal open/close, sidebar expand/collapse, dark/light mode switch
- Any boolean state with a flip operation

**Gotchas:**
- Can toggle between non-boolean values: `useToggle('light', 'dark')`
