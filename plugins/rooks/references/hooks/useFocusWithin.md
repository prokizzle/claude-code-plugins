# useFocusWithin

**Purpose:** Returns true if the attached element or any of its descendants has focus.

**Import:** `import { useFocusWithin } from 'rooks'`

**Signature:**
```tsx
function useFocusWithin(): [boolean, RefObject<HTMLElement>]
```

**Returns:** `[isFocusWithin, ref]`

**Example:**
```tsx
import { useFocusWithin } from 'rooks'

function FormContainer() {
  const [isFocusWithin, ref] = useFocusWithin()

  return (
    <div
      ref={ref}
      style={{ background: isFocusWithin ? '#f0f0ff' : '#fff' }}
    >
      <input placeholder="Email" />
      <input placeholder="Password" />
    </div>
  )
}
```

**When to use:**
- Highlighting form containers on focus, showing contextual toolbars

**Gotchas:**
- Fires on any focus change within the subtree — more broadly scoped than `useFocus`
