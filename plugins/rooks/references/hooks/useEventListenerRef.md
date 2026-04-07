# useEventListenerRef

**Purpose:** Returns a callback ref that automatically attaches an event listener to the element.

**Import:** `import { useEventListenerRef } from 'rooks'`

**Signature:**
```tsx
function useEventListenerRef(
  eventName: string,
  handler: EventListener,
  options?: AddEventListenerOptions
): RefCallback<HTMLElement>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| eventName | `string` | Event name |
| handler | `EventListener` | Event handler |
| options | `AddEventListenerOptions` (optional) | AddEventListener options |

**Returns:** Callback ref

**Example:**
```tsx
import { useEventListenerRef } from 'rooks'

function HoverHighlight() {
  const ref = useEventListenerRef('mouseover', () => {
    console.log('Hovered!')
  })

  return <div ref={ref}>Hover over me</div>
}
```

**When to use:**
- Attaching event listeners via ref

**Gotchas:**
- Listener is removed automatically when the element unmounts
