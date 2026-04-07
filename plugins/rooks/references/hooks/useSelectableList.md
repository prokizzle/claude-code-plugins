# useSelectableList

**Purpose:** Manages single-item selection from a list (radio button pattern).

**Import:** `import { useSelectableList } from 'rooks'`

**Signature:**
```tsx
function useSelectableList<T>(
  list: T[],
  initialIndex?: number,
  allowUnselect?: boolean
): [T | null, SelectableListControls<T>]

interface SelectableListControls<T> {
  matchSelection: (index: number) => boolean
  toggleSelection: (index: number) => void
  updateSelection: (index: number) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| list | `T[]` | List of items |
| initialIndex | `number` (optional) | Initially selected index |
| allowUnselect | `boolean` (optional) | Allow deselecting all |

**Returns:** `[selectedItem, controls]`

**Example:**
```tsx
import { useSelectableList } from 'rooks'

function ColorPicker() {
  const colors = ['red', 'green', 'blue']
  const [selected, { matchSelection, toggleSelection }] = useSelectableList(colors, 0, true)

  return (
    <div>
      {colors.map((color, i) => (
        <button
          key={color}
          style={{ background: matchSelection(i) ? color : 'gray' }}
          onClick={() => toggleSelection(i)}
        >
          {color}
        </button>
      ))}
    </div>
  )
}
```

**When to use:**
- Radio button groups, tab selectors, single-selection lists

**Gotchas:**
- Returns `null` if nothing selected and `allowUnselect` is true
