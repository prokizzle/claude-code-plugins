# useOnHoverRef

**Purpose:** Returns a callback ref that fires callbacks on mouse enter and mouse leave.

**Import:** `import { useOnHoverRef } from 'rooks'`

**Signature:**
```tsx
function useOnHoverRef(
  onEnter: () => void,
  onLeave: () => void
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| onEnter | `() => void` | Called on mouse enter |
| onLeave | `() => void` | Called on mouse leave |

**Returns:** `[ref]` — attach to the element

**Example:**
```tsx
import { useOnHoverRef } from 'rooks'

function HoverCard() {
  const [ref] = useOnHoverRef(
    () => console.log('Hovered'),
    () => console.log('Left')
  )

  return <div ref={ref}>Hover over me</div>
}
```

**When to use:**
- Hover interactions without onMouseEnter/onMouseLeave props

**Gotchas:**
- Uses mouseenter/mouseleave (not mouseover/mouseout) — does not bubble
