# useFullscreen

**Purpose:** Manages the Fullscreen API for a given element.

**Import:** `import { useFullscreen } from 'rooks'`

**Signature:**
```tsx
function useFullscreen(): [
  boolean,
  { request: (ref: RefObject<HTMLElement>) => void, exit: () => void }
]
```

**Returns:** `[isFullscreen, { request, exit }]`

**Example:**
```tsx
import { useFullscreen } from 'rooks'
import { useRef } from 'react'

function VideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isFs, { request, exit }] = useFullscreen()

  return (
    <>
      <video ref={videoRef} src="video.mp4" />
      <button onClick={() => isFs ? exit() : request(videoRef)}>
        {isFs ? 'Exit' : 'Enter'} Fullscreen
      </button>
    </>
  )
}
```

**When to use:**
- Video players, presentation modes, immersive content

**Gotchas:**
- Fullscreen must be triggered by a user gesture — cannot call on mount
