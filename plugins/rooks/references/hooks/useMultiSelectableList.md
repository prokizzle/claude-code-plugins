# useMultiSelectableList

**Purpose:** Manages multi-item selection from a list (checkbox pattern).

**Import:** `import { useMultiSelectableList } from 'rooks'`

**Signature:**
```tsx
function useMultiSelectableList<T>(
  list: T[],
  initialIndices?: number[],
  allowUnselect?: boolean
): [T[], MultiSelectableListControls<T>]

interface MultiSelectableListControls<T> {
  matchSelection: (index: number) => boolean
  toggleSelection: (index: number) => void
  updateSelections: (indices: number[]) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| list | `T[]` | List of items |
| initialIndices | `number[]` (optional) | Initially selected indices |
| allowUnselect | `boolean` (optional) | Allow deselecting all |

**Returns:** `[selectedItems, controls]`

**Example:**
```tsx
import { useMultiSelectableList } from 'rooks'

function TagPicker() {
  const tags = ['react', 'vue', 'svelte', 'angular']
  const [selected, { matchSelection, toggleSelection }] = useMultiSelectableList(tags, [], true)

  return (
    <div>
      {tags.map((tag, i) => (
        <label key={tag}>
          <input
            type="checkbox"
            checked={matchSelection(i)}
            onChange={() => toggleSelection(i)}
          />
          {tag}
        </label>
      ))}
      <p>Selected: {selected.join(', ')}</p>
    </div>
  )
}
```

**When to use:**
- Checkbox groups, multi-select dropdowns, tag pickers

**Gotchas:**
- Returns array of selected values (not indices)
