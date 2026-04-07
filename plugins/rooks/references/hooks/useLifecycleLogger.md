# useLifecycleLogger

**Purpose:** Logs mount, update (with changed props), and unmount events to console.

**Import:** `import { useLifecycleLogger } from 'rooks'`

**Signature:**
```tsx
function useLifecycleLogger(
  componentName: string,
  ...rest: unknown[]
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| componentName | `string` | Name to log |
| ...rest | `unknown[]` | Additional values to log |

**Returns:** `void`

**Example:**
```tsx
import { useLifecycleLogger } from 'rooks'

function MyComponent({ id, name }: { id: string, name: string }) {
  useLifecycleLogger('MyComponent', { id, name })

  return <div>{name}</div>
}
// Logs: "MyComponent mounted", "MyComponent updated", "MyComponent unmounted"
```

**When to use:**
- Debugging unexpected re-renders during development

**Gotchas:**
- Remove before production — each render logs to console
