# useDeepCompareEffect

**Purpose:** Like `useEffect` but uses deep equality (not reference equality) for dependencies.

**Import:** `import { useDeepCompareEffect } from 'rooks'`

**Signature:**
```tsx
function useDeepCompareEffect(
  callback: EffectCallback,
  deps: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `EffectCallback` | Effect function |
| deps | `DependencyList` | Dependencies compared by deep equality |

**Returns:** `void`

**Example:**
```tsx
import { useDeepCompareEffect } from 'rooks'

function ConfigProcessor({ config }: { config: { theme: string } }) {
  useDeepCompareEffect(() => {
    // Only runs when config's VALUES change, not reference
    processConfig(config)
  }, [config])

  return <div>Theme: {config.theme}</div>
}
```

**When to use:**
- When deps are objects/arrays that change reference but not value on each render

**Gotchas:**
- Slightly slower than useEffect due to deep comparison — only use when needed
