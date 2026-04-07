# useNavigatorLanguage

**Purpose:** Returns the browser's preferred language (`navigator.language`).

**Import:** `import { useNavigatorLanguage } from 'rooks'`

**Signature:**
```tsx
function useNavigatorLanguage(): string | undefined
```

**Returns:** Language code (e.g., 'en-US') or undefined on SSR

**Example:**
```tsx
import { useNavigatorLanguage } from 'rooks'

function LanguageAware() {
  const lang = useNavigatorLanguage()

  return <p>Your browser language: {lang}</p>
}
```

**When to use:**
- Auto-detecting user language preference

**Gotchas:**
- SSR-safe — returns `undefined` on server
