# useIsDroppingFiles

**Purpose:** Returns true when files are actively being dragged anywhere on the page.

**Import:** `import { useIsDroppingFiles } from 'rooks'`

**Signature:**
```tsx
function useIsDroppingFiles(): boolean
```

**Returns:** `boolean` — true when files are being dragged

**Example:**
```tsx
import { useIsDroppingFiles } from 'rooks'

function DropZone() {
  const isDropping = useIsDroppingFiles()

  return (
    <div className={isDropping ? 'highlighted' : ''}>
      {isDropping ? 'Drop files here!' : 'Drag files to upload'}
    </div>
  )
}
```

**When to use:**
- Highlighting drop zones globally when a drag starts

**Gotchas:**
- Returns true for any file drag on the page, not just over a specific element
