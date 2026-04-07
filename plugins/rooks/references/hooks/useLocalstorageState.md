# useLocalstorageState

**Purpose:** A drop-in replacement for `useState` that automatically syncs the value to localStorage.

**Import:** `import { useLocalstorageState } from 'rooks'`

**Signature:**
```tsx
function useLocalstorageState<T>(
  key: string,
  defaultValue?: T
): [T | null, Dispatch<SetStateAction<T>>, () => void]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| key | `string` | localStorage key |
| defaultValue | `T` (optional) | Initial value if key is absent |

**Returns:** `[value, setValue, removeItem]` — value is `null` if key absent and no default given

**Example:**
```tsx
import { useLocalstorageState } from 'rooks'

function ThemeToggle() {
  const [theme, setTheme, removeTheme] = useLocalstorageState('theme', 'light')

  return (
    <>
      <span>Current: {theme}</span>
      <button onClick={() => setTheme('dark')}>Dark</button>
      <button onClick={() => removeTheme()}>Reset</button>
    </>
  )
}
```

**When to use:**
- User preferences (theme, language, sidebar state) that should survive page refresh
- Any useState where persistence across sessions is wanted

**Gotchas:**
- SSR: returns `null` on server (localStorage is browser-only). Guard with `typeof window !== 'undefined'` or use with `useIsomorphicEffect`
- Stored as JSON — value must be serializable
- Multiple components using the same key will NOT sync in real-time (no cross-tab storage events). Use `useBroadcastChannel` for cross-tab sync
