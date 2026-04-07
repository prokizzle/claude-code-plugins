# useFocus

**Purpose:** Returns whether the attached element has focus, and the element ref.

**Import:** `import { useFocus } from 'rooks'`

**Signature:**
```tsx
function useFocus(): [boolean, RefObject<HTMLElement>]
```

**Returns:** `[isFocused, ref]`

**Example:**
```tsx
import { useFocus } from 'rooks'

function StyledInput() {
  const [isFocused, ref] = useFocus()

  return (
    <input
      ref={ref}
      style={{ borderColor: isFocused ? 'blue' : 'gray' }}
    />
  )
}
```

**When to use:**
- Styling focused elements, focus-dependent UI
