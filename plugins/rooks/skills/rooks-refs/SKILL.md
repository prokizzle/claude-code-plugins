---
name: rooks-refs
description: Use when combining multiple refs onto one element, avoiding stale closures in callbacks, bridging callback refs with state, attaching event listeners via ref, or managing ref lifecycle patterns in React.
---

# Rooks — Utilities & Refs

Import: `import { useFreshRef } from 'rooks'` (tree-shakeable)

## Stale Closure Prevention

| Hook | Purpose |
|------|---------|
| `useFreshRef` | Ref that always holds the latest value — safe in closures |
| `useFreshCallback` | Callback that always calls the latest version of a function |
| `useFreshTick` | Like `useFreshRef` but specifically for functions |

```tsx
// Without useFreshRef: stale closure in setInterval
const countRef = useFreshRef(count)
useEffect(() => {
  const id = setInterval(() => {
    console.log(countRef.current) // always latest value
  }, 1000)
  return () => clearInterval(id)
}, []) // empty deps — no stale closure
```

## Combining Refs

| Hook | Purpose |
|------|---------|
| `useForkRef` | Merges two refs (mutable or callback) into one callback ref |
| `useMergeRefs` | Merges any number of refs into one callback ref |

```tsx
// Pass both a forwarded ref and a local ref to the same element
const combinedRef = useForkRef(forwardedRef, localRef)
return <div ref={combinedRef} />
```

## Ref Utilities

| Hook | Purpose |
|------|---------|
| `useRefElement` | Bridges a callback ref to a state variable |
| `useEventListenerRef` | Callback ref that attaches an event listener |

```tsx
// useRefElement — get the DOM element as state for use in effects
const [element, ref] = useRefElement<HTMLDivElement>()
useEffect(() => {
  if (element) initPlugin(element)
}, [element])
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
