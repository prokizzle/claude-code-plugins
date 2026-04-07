# useScreenDetailsApi

**Purpose:** Provides details about all connected screens (multi-monitor setups).

**Import:** `import { useScreenDetailsApi } from 'rooks'`

**Signature:**
```tsx
function useScreenDetailsApi(): {
  screens: ScreenDetailed[]
  currentScreen: ScreenDetailed | null
}
```

**Returns:** `{ screens, currentScreen }` or nulls on unsupported browsers

**Example:**
```tsx
import { useScreenDetailsApi } from 'rooks'

function MultiMonitorInfo() {
  const { screens, currentScreen } = useScreenDetailsApi()

  return (
    <div>
      <p>Connected screens: {screens.length}</p>
      <p>Current: {currentScreen?.width}x{currentScreen?.height}</p>
    </div>
  )
}
```

**When to use:**
- Multi-monitor aware applications

**Gotchas:**
- Requires `'window-management'` permission. Single-monitor systems return one entry
