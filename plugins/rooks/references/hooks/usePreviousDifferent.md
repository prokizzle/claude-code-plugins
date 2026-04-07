# usePreviousDifferent

**Purpose:** Returns the last value that was different from the current value.

**Import:** `import { usePreviousDifferent } from 'rooks'`

**Signature:**
```tsx
function usePreviousDifferent<T>(value: T): T | null
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | Current value to track |

**Returns:** Previous different value, or `null` until a change occurs

**Example:**
```tsx
import { usePreviousDifferent } from 'rooks'
import { useState } from 'react'

function SearchTracker() {
  const [query, setQuery] = useState('')
  const previousQuery = usePreviousDifferent(query)

  return (
    <div>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      {previousQuery && <p>Previous search: {previousQuery}</p>}
    </div>
  )
}
```

**When to use:**
- Detecting actual value changes (ignoring no-change re-renders)
- Showing "changed from X to Y" UI

**Gotchas:**
- Returns `null` until a change has occurred
