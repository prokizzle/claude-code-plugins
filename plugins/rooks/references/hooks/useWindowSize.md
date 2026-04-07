# useWindowSize

**Purpose:** Returns the current window dimensions, updating on resize.

**Import:** `import { useWindowSize } from 'rooks'`

**Signature:**
```tsx
function useWindowSize(): {
  innerWidth: number | undefined
  innerHeight: number | undefined
  outerWidth: number | undefined
  outerHeight: number | undefined
}
```

**Returns:** Window dimension values (undefined during SSR)

**Example:**
```tsx
import { useWindowSize } from 'rooks'

function ResponsiveLayout() {
  const { innerWidth } = useWindowSize()
  const isMobile = innerWidth != null && innerWidth < 768

  return isMobile ? <MobileLayout /> : <DesktopLayout />
}
```

**When to use:**
- Responsive logic that can't be done with CSS alone
- Dynamic canvas/chart sizing
- Conditional rendering based on viewport size

**Gotchas:**
- Returns `undefined` on SSR — guard with `!= null` before comparisons
- Prefer CSS media queries over this hook when possible — less re-rendering
- Updates on every resize event — consider pairing with `useThrottle` for expensive consumers
