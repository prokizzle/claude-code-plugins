# useMapState

**Purpose:** Manages a plain object (key-value map) in state with set/delete/clear methods.

**Import:** `import { useMapState } from 'rooks'`

**Signature:**
```tsx
function useMapState<T>(
  initialValue: Record<string, T>
): [Record<string, T>, UseMapStateControls<T>]

interface UseMapStateControls<T> {
  set: (key: string, value: T) => void
  setMultiple: (values: Record<string, T>) => void
  has: (key: string) => boolean
  delete: (key: string) => void
  deleteMultiple: (...keys: string[]) => void
  clear: () => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `Record<string, T>` | Starting map |

**Returns:** `[map, controls]`

**Example:**
```tsx
import { useMapState } from 'rooks'

function FormErrors() {
  const [errors, { set, delete: deleteError, clear }] = useMapState<string>({})

  return (
    <form onSubmit={() => {
      set('email', 'Invalid email')
      // later: deleteError('email')
    }}>
      {errors.email && <span>{errors.email}</span>}
    </form>
  )
}
```

**When to use:**
- Form validation errors keyed by field name
- Any state that needs key-based lookup with mutation methods

**Gotchas:**
- Keys are always strings. Use `useNativeMapState` if you need non-string keys
- `delete` is a reserved word in JS — destructure as `delete: deleteKey` or use `controls.delete(key)`
