# useDocumentTitle

**Purpose:** Declaratively sets `document.title`.

**Import:** `import { useDocumentTitle } from 'rooks'`

**Signature:**
```tsx
function useDocumentTitle(title: string): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| title | `string` | Document title to set |

**Returns:** `void`

**Example:**
```tsx
import { useDocumentTitle } from 'rooks'

function ProfilePage({ username }: { username: string }) {
  useDocumentTitle(`${username}'s Profile`)

  return <div>Profile of {username}</div>
}
```

**When to use:**
- Setting page title based on component state

**Gotchas:**
- SSR-safe — no-ops on server. Does not restore previous title on unmount
