# usePreviousImmediate

**Purpose:** Returns the immediately previous value (even if same as current).

**Import:** `import { usePreviousImmediate } from 'rooks'`

**Signature:**
```tsx
function usePreviousImmediate<T>(value: T): T | undefined
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | Current value to track |

**Returns:** Previous value, or `undefined` on first render

**Example:**
```tsx
import { usePreviousImmediate } from 'rooks'
import { useState } from 'react'

function AnimationTracker({ count }: { count: number }) {
  const prevCount = usePreviousImmediate(count)

  return (
    <div>
      <p>Current: {count}</p>
      <p>Previous: {prevCount}</p>
      {prevCount !== undefined && (
        <p>Direction: {count > prevCount ? '↑' : '↓'}</p>
      )}
    </div>
  )
}
```

**When to use:**
- Animation transitions between old and new values
- Comparing current vs previous render

**Gotchas:**
- Returns `undefined` on first render
