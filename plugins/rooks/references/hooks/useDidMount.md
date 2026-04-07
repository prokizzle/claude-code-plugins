# useDidMount

**Purpose:** Runs a callback once on component mount (componentDidMount equivalent).

**Import:** `import { useDidMount } from 'rooks'`

**Signature:**
```tsx
function useDidMount(callback: () => void | (() => void)): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void \| (() => void)` | Function to run on mount, can return cleanup |

**Returns:** `void`

**Example:**
```tsx
import { useDidMount } from 'rooks'

function AnalyticsTracker() {
  useDidMount(() => {
    initAnalytics()
    return () => cleanup()
  })

  return <div>Page content</div>
}
```

**When to use:**
- One-time initialization that should only run on mount

**Gotchas:**
- Callback can return a cleanup function that runs on unmount
