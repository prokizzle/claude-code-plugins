# useInput

**Purpose:** Manages controlled input state (value + onChange + reset).

**Import:** `import { useInput } from 'rooks'`

**Signature:**
```tsx
function useInput(initialValue?: string): [string, UseInputControls]

interface UseInputControls {
  onChange: ChangeEventHandler<HTMLInputElement>
  reset: () => void
  setValue: Dispatch<SetStateAction<string>>
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `string` (optional) | Starting value |

**Returns:** `[value, controls]`

**Example:**
```tsx
import { useInput } from 'rooks'

function SearchForm() {
  const [query, { onChange, reset }] = useInput('')

  return (
    <form onSubmit={e => { e.preventDefault(); search(query); reset() }}>
      <input value={query} onChange={onChange} />
      <button type="submit">Search</button>
    </form>
  )
}
```

**When to use:**
- Controlled input state management

**Gotchas:**
- Typed for string inputs only — use useState for numeric or other input types
