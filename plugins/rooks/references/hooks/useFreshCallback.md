# useFreshCallback

**Purpose:** Returns a stable callback function that always invokes the latest version of the provided function.

**Import:** `import { useFreshCallback } from 'rooks'`

**Signature:**
```tsx
function useFreshCallback<T extends (...args: unknown[]) => unknown>(
  callback: T
): T
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `T` | Function to wrap |

**Returns:** Stable function that calls latest callback

**Example:**
```tsx
import { useFreshCallback } from 'rooks'
import { memo } from 'react'

const Child = memo(({ onClick }: { onClick: () => void }) => (
  <button onClick={onClick}>Click me</button>
))

function Parent() {
  const [count, setCount] = useState(0)
  const handleClick = useFreshCallback(() => {
    console.log('Current count:', count) // always latest
  })

  return <Child onClick={handleClick} />
}
```

**When to use:**
- Passing a callback to a child component that uses `React.memo` — stable reference, but always calls latest implementation

**Gotchas:**
- The returned function reference is stable (doesn't change between renders) — safe in dependency arrays
