# useIntervalWhen

**Purpose:** Like `setInterval` but only runs while a condition is true, with automatic cleanup.

**Import:** `import { useIntervalWhen } from 'rooks'`

**Signature:**
```tsx
function useIntervalWhen(
  callback: () => void,
  ms: number,
  when: boolean,
  startImmediately?: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Called each interval |
| ms | `number` | Interval in milliseconds |
| when | `boolean` | Only runs when true |
| startImmediately | `boolean` (optional) | Fire immediately when true |

**Returns:** `void`

**Example:**
```tsx
import { useIntervalWhen } from 'rooks'
import { useDocumentVisibilityState } from 'rooks'

function PollingComponent() {
  const visibility = useDocumentVisibilityState()
  const isVisible = visibility === 'visible'

  useIntervalWhen(() => {
    refresh()
  }, 5000, isVisible, true)

  return <div>Polling when visible</div>
}
```

**When to use:**
- Polling that should pause when component is hidden
- Conditional intervals

**Gotchas:**
- Resets the interval timer whenever `when` toggles. Use `startImmediately: true` for polling patterns where you want an immediate first fetch
