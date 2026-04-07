# useMutationObserver

**Purpose:** Observes DOM mutations on a referenced element using MutationObserver.

**Import:** `import { useMutationObserver } from 'rooks'`

**Signature:**
```tsx
function useMutationObserver(
  ref: RefObject<HTMLElement>,
  callback: MutationCallback,
  options?: MutationObserverInit
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ref | `RefObject<HTMLElement>` | Element to observe |
| callback | `MutationCallback` | Called on mutations |
| options | `MutationObserverInit` (optional) | What to observe |

**Returns:** `void`

**Example:**
```tsx
import { useMutationObserver } from 'rooks'
import { useRef } from 'react'

function MutationWatcher() {
  const ref = useRef<HTMLDivElement>(null)

  useMutationObserver(ref, (mutations) => {
    mutations.forEach(m => console.log('Mutation:', m.type))
  }, { childList: true })

  return <div ref={ref}>Watch for DOM changes</div>
}
```

**When to use:**
- Detecting DOM changes from third-party scripts

**Gotchas:**
- Don't mutate the observed element inside the callback — infinite loop
