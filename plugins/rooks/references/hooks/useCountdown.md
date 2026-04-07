# useCountdown

**Purpose:** Counts down to a target timestamp, calling a callback each second.

**Import:** `import { useCountdown } from 'rooks'`

**Signature:**
```tsx
function useCountdown(
  endTime: number,
  options?: { interval?: number, onEnd?: () => void }
): number
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| endTime | `number` | Unix timestamp in milliseconds |
| options.interval | `number` (optional) | Update interval in ms, default 1000 |
| options.onEnd | `() => void` (optional) | Callback when countdown reaches 0 |

**Returns:** Remaining seconds

**Example:**
```tsx
import { useCountdown } from 'rooks'

function SaleTimer() {
  const endTime = Date.now() + 3600000 // 1 hour from now
  const remaining = useCountdown(endTime, {
    onEnd: () => console.log('Sale ended!')
  })

  const minutes = Math.floor(remaining / 60)
  const seconds = remaining % 60

  return <div>Time left: {minutes}:{seconds.toString().padStart(2, '0')}</div>
}
```

**When to use:**
- Flash sale timers, session expiration warnings, OTP countdowns

**Gotchas:**
- `endTime` is a Unix timestamp in milliseconds (Date.now() format)
