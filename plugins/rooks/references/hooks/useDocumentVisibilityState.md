# useDocumentVisibilityState

**Purpose:** Returns the current document visibility state ('visible' | 'hidden') and updates when the tab is switched.

**Import:** `import { useDocumentVisibilityState } from 'rooks'`

**Signature:**
```tsx
function useDocumentVisibilityState(): DocumentVisibilityState
```

**Returns:** `'visible'` | `'hidden'`

**Example:**
```tsx
import { useDocumentVisibilityState } from 'rooks'
import { useEffect } from 'react'

function VideoPlayer() {
  const visibility = useDocumentVisibilityState()

  useEffect(() => {
    if (visibility === 'hidden') {
      pauseVideo()
    } else {
      resumeVideo()
    }
  }, [visibility])

  return <video src="video.mp4" />
}
```

**When to use:**
- Pausing video/audio when tab is hidden, pausing timers, analytics

**Gotchas:**
- SSR returns 'visible' (document not available on server)
