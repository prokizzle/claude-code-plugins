# useEffectOnceWhen

**Purpose:** Runs a callback exactly once when a condition becomes true, then never again.

**Import:** `import { useEffectOnceWhen } from 'rooks'`

**Signature:**
```tsx
function useEffectOnceWhen(
  callback: () => void,
  condition?: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Function to run once |
| condition | `boolean` (optional) | Condition to trigger on |

**Returns:** `void`

**Example:**
```tsx
import { useEffectOnceWhen } from 'rooks'

function DataLoader({ isAuthenticated }: { isAuthenticated: boolean }) {
  useEffectOnceWhen(() => {
    loadUserData()
  }, isAuthenticated)

  return <div>Dashboard</div>
}
```

**When to use:**
- Fire a one-time effect when authentication completes, a feature flag loads, etc.

**Gotchas:**
- If condition is true on mount, fires immediately on mount
