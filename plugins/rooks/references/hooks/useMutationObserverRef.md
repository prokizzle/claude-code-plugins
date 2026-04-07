# useMutationObserverRef

**Purpose:** Same as `useMutationObserver` but returns a callback ref instead of taking an existing ref.

**Import:** `import { useMutationObserverRef } from 'rooks'`

**Signature:**
```tsx
function useMutationObserverRef(
  callback: MutationCallback,
  options?: MutationObserverInit
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `MutationCallback` | Called on mutations |
| options | `MutationObserverInit` (optional) | What to observe |

**Returns:** `[ref]`

**Example:**
```tsx
import { useMutationObserverRef } from 'rooks'

function MutationWatcher() {
  const [ref] = useMutationObserverRef(
    (mutations) => mutations.forEach(m => console.log(m.type)),
    { childList: true }
  )

  return <div ref={ref}>Watch for DOM changes</div>
}
```
