# useGetIsMounted

**Purpose:** Returns a function that checks whether the component is still mounted — prevents setState on unmounted components.

**Import:** `import { useGetIsMounted } from 'rooks'`

**Signature:**
```tsx
function useGetIsMounted(): () => boolean
```

**Returns:** A function that returns `true` if component is still mounted

**Example:**
```tsx
import { useGetIsMounted } from 'rooks'
import { useState, useEffect } from 'react'

function UserProfile() {
  const [data, setData] = useState(null)
  const getIsMounted = useGetIsMounted()

  useEffect(() => {
    fetchData().then(result => {
      if (getIsMounted()) {
        setData(result)
      }
    })
  }, [])

  return data ? <div>{data.name}</div> : <span>Loading...</span>
}
```

**When to use:**
- Async callbacks (fetch, setTimeout) that call setState

**Gotchas:**
- The returned function is stable across renders — safe in closures
