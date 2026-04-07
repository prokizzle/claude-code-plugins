# useIsomorphicEffect

**Purpose:** Uses `useLayoutEffect` in browser and `useEffect` on server to eliminate SSR hydration warnings.

**Import:** `import { useIsomorphicEffect } from 'rooks'`

**Signature:**
```tsx
function useIsomorphicEffect(
  effect: EffectCallback,
  deps?: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| effect | `EffectCallback` | Effect function |
| deps | `DependencyList` (optional) | Dependencies |

**Returns:** `void`

**Example:**
```tsx
import { useIsomorphicEffect } from 'rooks'

function MeasureElement() {
  useIsomorphicEffect(() => {
    // Safe in Next.js / SSR
    measureDOM()
  }, [])

  return <div>Content</div>
}
```

**When to use:**
- Any `useLayoutEffect` call in a Next.js / SSR project

**Gotchas:**
- Drop-in replacement for `useLayoutEffect` — no behavior change in the browser
