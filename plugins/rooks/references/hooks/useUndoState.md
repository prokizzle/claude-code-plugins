# useUndoState

**Purpose:** A drop-in replacement for `useState` with built-in undo/redo capability.

**Import:** `import { useUndoState } from 'rooks'`

**Signature:**
```tsx
function useUndoState<T>(
  defaultValue: T
): [T, Dispatch<SetStateAction<T>>, UndoStateControls<T>]

interface UndoStateControls<T> {
  undo: () => void
  redo: () => void
  past: T[]
  future: T[]
  canUndo: boolean
  canRedo: boolean
  reset: (value?: T) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| defaultValue | `T` | Initial state value |

**Returns:** `[state, setState, controls]`

**Example:**
```tsx
import { useUndoState } from 'rooks'

function TextEditor() {
  const [text, setText, { undo, canUndo, redo, canRedo }] = useUndoState('')
  return (
    <>
      <textarea value={text} onChange={e => setText(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
    </>
  )
}
```

**When to use:**
- Text editors, drawing apps, form builders — anything where undo is expected
- Complex state manipulation sequences

**Gotchas:**
- History grows unboundedly — add your own max-length trimming for large state
- Each `setState` call adds an entry to history — batch rapid changes if needed
