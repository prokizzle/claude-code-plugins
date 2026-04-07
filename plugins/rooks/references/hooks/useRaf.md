# useRaf

**Purpose:** Runs a callback on every `requestAnimationFrame` tick while active.

**Import:** `import { useRaf } from 'rooks'`

**Signature:**
```tsx
function useRaf(
  callback: (timeElapsed: number) => void,
  isActive?: boolean
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `(timeElapsed: number) => void` | Called each frame with elapsed time |
| isActive | `boolean` (optional, default true) | Stops RAF loop when false |

**Returns:** `void`

**Example:**
```tsx
import { useRaf } from 'rooks'
import { useState } from 'react'

function AnimatedProgress() {
  const [progress, setProgress] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)

  useRaf((elapsed) => {
    setProgress(Math.min(elapsed / 3000, 1))
  }, isAnimating)

  return (
    <>
      <div style={{ width: `${progress * 100}%` }}>Progress</div>
      <button onClick={() => setIsAnimating(!isAnimating)}>
        {isAnimating ? 'Stop' : 'Start'}
      </button>
    </>
  )
}
```

**When to use:**
- Smooth animations, game loops

**Gotchas:**
- Callback runs at display refresh rate (~60fps). Always guard with `isActive` to stop the loop — an always-running RAF loop is expensive
