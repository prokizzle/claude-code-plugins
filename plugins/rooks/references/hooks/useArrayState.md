# useArrayState

**Purpose:** Manages an array in state with built-in mutation methods (push, pop, filter, sort, etc.) that always produce a new array.

**Import:** `import { useArrayState } from 'rooks'`

**Signature:**
```tsx
function useArrayState<T>(
  initialValue: T[]
): [T[], UseArrayStateControls<T>]

interface UseArrayStateControls<T> {
  push: (...items: T[]) => void
  pop: () => void
  unshift: (...items: T[]) => void
  shift: () => void
  reverse: () => void
  sort: (compareFn?: (a: T, b: T) => number) => void
  clear: () => void
  removeAt: (index: number) => void
  insertAt: (index: number, item: T) => void
  updateAt: (index: number, item: T) => void
  replaceAt: (index: number, item: T) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `T[]` | Starting array |

**Returns:** `[array, controls]`

**Example:**
```tsx
import { useArrayState } from 'rooks'

function TodoList() {
  const [todos, { push, removeAt }] = useArrayState<string>([])

  return (
    <>
      {todos.map((t, i) => (
        <div key={i}>{t} <button onClick={() => removeAt(i)}>×</button></div>
      ))}
      <button onClick={() => push('New todo')}>Add</button>
    </>
  )
}
```

**When to use:**
- Lists that need frequent add/remove/reorder operations
- When you want to avoid manual spread operators for array mutations

**Gotchas:**
- All control methods produce new arrays (immutable) — safe for React reconciliation
- `removeAt` and `insertAt` are index-based — recalculate indices after mutations
