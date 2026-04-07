# useDocumentEventListener

**Purpose:** Typed wrapper for `document.addEventListener` with automatic cleanup.

**Import:** `import { useDocumentEventListener } from 'rooks'`

**Signature:**
```tsx
function useDocumentEventListener(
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
import { useDocumentEventListener } from 'rooks'

function VisibilityHandler() {
  useDocumentEventListener('visibilitychange', () => {
    console.log('Visibility changed:', document.visibilityState)
  })

  return <div>Switch tabs to see visibility change</div>
}
```

**When to use:**
- Generic document event listening

**Gotchas:**
- Prefer specific hooks (useKey, useOutsideClickRef) where available
