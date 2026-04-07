# useWindowEventListener

**Purpose:** Typed wrapper for `window.addEventListener` with automatic cleanup.

**Import:** `import { useWindowEventListener } from 'rooks'`

**Signature:**
```tsx
function useWindowEventListener(
  eventName: string,
  handler: EventListener,
  options?: AddEventListenerOptions
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| eventName | `string` | Event name |
| handler | `EventListener` | Event handler |
| options | `AddEventListenerOptions` (optional) | AddEventListener options |

**Returns:** `void`

**Example:**
```tsx
import { useWindowEventListener } from 'rooks'

function KeyboardHandler() {
  useWindowEventListener('keydown', (e) => {
    console.log('Key pressed:', (e as KeyboardEvent).key)
  })

  return <div>Press any key</div>
}
```

**When to use:**
- Generic window event listening

**Gotchas:**
- Removes listener on unmount automatically
