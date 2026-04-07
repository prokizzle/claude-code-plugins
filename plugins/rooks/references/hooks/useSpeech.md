# useSpeech

**Purpose:** Text-to-speech synthesis using the Web Speech API.

**Import:** `import { useSpeech } from 'rooks'`

**Signature:**
```tsx
function useSpeech(
  text: string,
  options?: SpeechSynthesisUtterance
): { isPlaying: boolean, status: string, voiceInfo: object }
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| text | `string` | Text to speak |
| options | `SpeechSynthesisUtterance` (optional) | lang, rate, pitch, etc. |

**Returns:** `{ isPlaying, status, voiceInfo }`

**Example:**
```tsx
import { useSpeech } from 'rooks'
import { useState } from 'react'

function SpeechDemo() {
  const [text, setText] = useState('Hello, world!')
  const { isPlaying, status } = useSpeech(text, { lang: 'en-US' })

  return (
    <div>
      <input value={text} onChange={e => setText(e.target.value)} />
      <p>Status: {status}</p>
      {isPlaying && <p>Speaking...</p>}
    </div>
  )
}
```

**When to use:**
- Accessibility, voice feedback, reading content aloud

**Gotchas:**
- Requires user interaction to start in some browsers. SSR returns empty state
