# useOnLongHover

**Purpose:** Fires a callback after the element has been hovered for a specified duration.

**Import:** `import { useOnLongHover } from 'rooks'`

**Signature:**
```tsx
function useOnLongHover(
  ref: RefObject<HTMLElement>,
  handler: () => void,
  options?: { delay?: number }
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ref | `RefObject<HTMLElement>` | Element to monitor |
| handler | `() => void` | Called after hover duration |
| options.delay | `number` (optional) | Delay in ms, default 500 |

**Returns:** `void`

**Example:**
```tsx
import { useOnLongHover } from 'rooks'
import { useRef } from 'react'

function TooltipTrigger() {
  const ref = useRef<HTMLDivElement>(null)
  useOnLongHover(ref, () => showTooltip(), { delay: 300 })

  return <div ref={ref}>Hover for 300ms to show tooltip</div>
}
```

**When to use:**
- Tooltip delays, preview-on-hover patterns

**Gotchas:**
- Default delay is 500ms
