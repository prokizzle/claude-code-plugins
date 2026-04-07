# useNativeMapState

**Purpose:** Manages an ES6 `Map()` object in state.

**Import:** `import { useNativeMapState } from 'rooks'`

**Signature:**
```tsx
function useNativeMapState<K, V>(
  initialValue?: Map<K, V>
): [Map<K, V>, NativeMapControls<K, V>]

interface NativeMapControls<K, V> {
  set: (key: K, value: V) => void
  delete: (key: K) => void
  clear: () => void
  has: (key: K) => boolean
  get: (key: K) => V | undefined
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `Map<K, V>` (optional) | Starting map |

**Returns:** `[map, controls]`

**Example:**
```tsx
import { useNativeMapState } from 'rooks'

function UserCache() {
  const [users, { set, get, has }] = useNativeMapState<number, User>()

  return (
    <div>
      <button onClick={() => set(1, { id: 1, name: 'Alice' })}>
        Cache user 1
      </button>
      {has(1) && <p>User 1: {get(1)?.name}</p>}
    </div>
  )
}
```

**When to use:**
- When keys are non-strings (numbers, objects). For string keys, `useMapState` is simpler

**Gotchas:**
- Use when keys are non-strings (numbers, objects). For string keys, `useMapState` is simpler
