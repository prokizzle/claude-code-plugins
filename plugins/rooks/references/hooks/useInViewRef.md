# useInViewRef

**Purpose:** Returns a callback ref and a boolean indicating whether the element is currently visible in the viewport.

**Import:** `import { useInViewRef } from 'rooks'`

**Signature:**
```tsx
function useInViewRef(
  options?: IntersectionObserverInit,
  when?: boolean
): [boolean, RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| options | `IntersectionObserverInit` (optional) | threshold, rootMargin, root |
| when | `boolean` (optional, default `true`) | Disable observer when false |

**Returns:** `[isInView, ref]`

**Example:**
```tsx
import { useInViewRef } from 'rooks'

function LazySection() {
  const [inView, ref] = useInViewRef({ threshold: 0.1 })

  return (
    <section ref={ref}>
      {inView ? <ExpensiveContent /> : <Placeholder />}
    </section>
  )
}
```

**When to use:**
- Lazy loading images or heavy components
- Triggering animations when elements scroll into view
- Infinite scroll triggers

**Gotchas:**
- `threshold: 0` (default) means any pixel visible triggers true — use `threshold: 0.5` for "half visible"
- `rootMargin: '0px 0px -100px 0px'` delays trigger until element is 100px into viewport
