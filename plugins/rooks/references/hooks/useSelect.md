# useSelect

**Purpose:** Select a value from an array by index, with next/previous navigation.

**Import:** `import { useSelect } from 'rooks'`

**Signature:**
```tsx
function useSelect<T>(
  list: T[],
  initialIndex?: number
): [T, SelectControls]

interface SelectControls {
  index: number
  setIndex: (n: number) => void
  item: any
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| list | `T[]` | List of items |
| initialIndex | `number` (optional) | Starting index |

**Returns:** `[selectedItem, controls]`

**Example:**
```tsx
import { useSelect } from 'rooks'

function ImageCarousel({ images }: { images: string[] }) {
  const [current, { index, setIndex }] = useSelect(images, 0)

  return (
    <div>
      <img src={current} alt="Carousel" />
      <button onClick={() => setIndex(Math.max(0, index - 1))}>Prev</button>
      <button onClick={() => setIndex(Math.min(images.length - 1, index + 1))}>Next</button>
    </div>
  )
}
```

**When to use:**
- Carousel navigation, step wizards, tab selectors

**Gotchas:**
- Does not wrap around — setIndex with out-of-bounds index is ignored
