# useIntersectionObserverRef

**Purpose:** Full IntersectionObserver control — returns a callback ref and the full IntersectionObserverEntry.

**Import:** `import { useIntersectionObserverRef } from 'rooks'`

**Signature:**
```tsx
function useIntersectionObserverRef(
  callback: IntersectionObserverCallback,
  options?: IntersectionObserverInit
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `IntersectionObserverCallback` | Full IntersectionObserver callback |
| options | `IntersectionObserverInit` (optional) | threshold, rootMargin, root |

**Returns:** `[ref]`

**Example:**
```tsx
import { useIntersectionObserverRef } from 'rooks'

function VisibilityTracker() {
  const [ref] = useIntersectionObserverRef(
    (entries) => {
      entries.forEach(entry => {
        console.log('Intersection ratio:', entry.intersectionRatio)
      })
    },
    { threshold: [0, 0.5, 1] }
  )

  return <div ref={ref}>Track my visibility</div>
}
```

**When to use:**
- When you need the full IntersectionObserverEntry (e.g., intersection ratio, bounding rect) vs. the simple boolean from `useInViewRef`
