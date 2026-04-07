# useSessionstorageState

**Purpose:** A drop-in replacement for `useState` that syncs to sessionStorage (cleared on tab close).

**Import:** `import { useSessionstorageState } from 'rooks'`

**Signature:**
```tsx
function useSessionstorageState<T>(
  key: string,
  defaultValue?: T
): [T | null, Dispatch<SetStateAction<T>>, () => void]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| key | `string` | sessionStorage key |
| defaultValue | `T` (optional) | Initial value if key absent |

**Returns:** `[value, setValue, removeItem]`

**Example:**
```tsx
import { useSessionstorageState } from 'rooks'

function Wizard() {
  const [step, setStep] = useSessionstorageState('wizard-step', 1)
  return <div>Step {step} <button onClick={() => setStep(s => s + 1)}>Next</button></div>
}
```

**When to use:**
- Multi-step forms or wizards where progress should survive a page refresh but not tab close
- Temporary user session data

**Gotchas:**
- SSR: same caveat as `useLocalstorageState` — returns `null` on server
- sessionStorage is per-tab — data is NOT shared across tabs
