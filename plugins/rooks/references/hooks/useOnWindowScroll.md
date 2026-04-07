# useOnWindowScroll

**Purpose:** Calls a handler whenever the window scrolls.

**Import:** `import { useOnWindowScroll } from 'rooks'`

**Signature:**
```tsx
function useOnWindowScroll(handler: (event: Event) => void): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| handler | `(event: Event) => void` | Called on scroll |

**Returns:** `void`

**Example:**
```tsx
import { useOnWindowScroll } from 'rooks'
import { useState } from 'react'

function ScrollProgress() {
  const [progress, setProgress] = useState(0)

  useOnWindowScroll(() => {
    const scrolled = window.scrollY
    const height = document.documentElement.scrollHeight - window.innerHeight
    setProgress(scrolled / height)
  })

  return <div>Scroll progress: {Math.round(progress * 100)}%</div>
}
```

**When to use:**
- Sticky headers, scroll-progress indicators

**Gotchas:**
- Fires on every scroll frame — throttle the handler for expensive operations
