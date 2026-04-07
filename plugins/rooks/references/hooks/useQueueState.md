# useQueueState

**Purpose:** Manages state as a FIFO queue with enqueue/dequeue operations.

**Import:** `import { useQueueState } from 'rooks'`

**Signature:**
```tsx
function useQueueState<T>(
  initialList: T[]
): [T[], QueueStateControls<T>]

interface QueueStateControls<T> {
  enqueue: (item: T) => void
  dequeue: () => T | undefined
  peek: () => T | undefined
  length: number
  isEmpty: boolean
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialList | `T[]` | Starting queue |

**Returns:** `[queue, controls]`

**Example:**
```tsx
import { useQueueState } from 'rooks'

function NotificationQueue() {
  const [queue, { enqueue, dequeue, peek, isEmpty }] = useQueueState<string>([])

  return (
    <div>
      <button onClick={() => enqueue('New notification')}>Add</button>
      <button onClick={() => dequeue()}>Process next</button>
      <p>Next: {peek()}</p>
      <p>Queue length: {queue.length}</p>
    </div>
  )
}
```

**When to use:**
- Notification systems, task queues, message processing

**Gotchas:**
- `dequeue()` returns the removed item; the array in state is always the remaining queue
