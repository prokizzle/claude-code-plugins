# usePictureInPictureApi

**Purpose:** Manages Picture-in-Picture mode for a video element.

**Import:** `import { usePictureInPictureApi } from 'rooks'`

**Signature:**
```tsx
function usePictureInPictureApi(
  ref: RefObject<HTMLVideoElement>
): { isInPiP: boolean, request: () => void, exit: () => void }
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ref | `RefObject<HTMLVideoElement>` | Video element ref |

**Returns:** `{ isInPiP, request, exit }`

**Example:**
```tsx
import { usePictureInPictureApi } from 'rooks'
import { useRef } from 'react'

function VideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const { isInPiP, request, exit } = usePictureInPictureApi(videoRef)

  return (
    <>
      <video ref={videoRef} src="video.mp4" controls />
      <button onClick={isInPiP ? exit : request}>
        {isInPiP ? 'Exit' : 'Enter'} PiP
      </button>
    </>
  )
}
```

**When to use:**
- Video players with Picture-in-Picture support

**Gotchas:**
- Must be triggered by user gesture. Not supported in all browsers — check `document.pictureInPictureEnabled`
