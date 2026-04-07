# useMediaMatch

**Purpose:** Returns a boolean indicating whether a CSS media query currently matches.

**Import:** `import { useMediaMatch } from 'rooks'`

**Signature:**
```tsx
function useMediaMatch(query: string): boolean
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| query | `string` | CSS media query |

**Returns:** `boolean`

**Example:**
```tsx
import { useMediaMatch } from 'rooks'

function ResponsiveComponent() {
  const isMobile = useMediaMatch('(max-width: 768px)')
  const isLandscape = useMediaMatch('(orientation: landscape)')

  return isMobile ? <MobileUI /> : <DesktopUI />
}
```

**When to use:**
- Conditional rendering based on media queries in JS

**Gotchas:**
- Returns `false` on SSR — guard SSR-sensitive rendering with a `useIsomorphicEffect`
