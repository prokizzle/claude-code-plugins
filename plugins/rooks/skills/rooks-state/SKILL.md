---
name: rooks-state
description: "Use when managing complex React state: arrays, maps, queues, counters, localStorage/sessionStorage, selection lists, undo history, toggle state, or previous value tracking. Covers 18 hooks from rooks."
---

# Rooks — State Management

Import: `import { useCounter } from 'rooks'` (tree-shakeable)

## Storage
| Hook | Purpose |
|------|---------|
| `useLocalstorageState` | useState synced to localStorage |
| `useSessionstorageState` | useState synced to sessionStorage |

```tsx
const [theme, setTheme, removeTheme] = useLocalstorageState('theme', 'light')
// setTheme('dark') persists to localStorage automatically
```

## Collections
| Hook | Purpose |
|------|---------|
| `useArrayState` | Array with push/pop/filter/sort methods |
| `useMapState` | Map with set/delete/clear methods |
| `useNativeMapState` | ES6 Map() state |
| `useQueueState` | Queue with enqueue/dequeue |
| `useCounter` | Numeric counter with increment/decrement |

```tsx
const [list, { push, removeAt, clear }] = useArrayState<string>([])
push('item') // immutable — returns new array

const [count, { increment, decrement, reset }] = useCounter(0)
```

## Selection
| Hook | Purpose |
|------|---------|
| `useSelectableList` | Single selection from a list (radio button pattern) |
| `useMultiSelectableList` | Multi-selection from a list (checkbox pattern) |
| `useSelect` | Select a value from an array by index |

```tsx
const [selected, { matchSelection, toggleSelection }] =
  useSelectableList(['red', 'green', 'blue'], 0, true)
```

## History & Previous Values
| Hook | Purpose |
|------|---------|
| `useUndoState` | useState with undo |
| `usePreviousDifferent` | Last value that was different from current |
| `usePreviousImmediate` | Previous value (same or different) |

```tsx
const [state, setState, { undo, canUndo }] = useUndoState('')
```

## Utilities
| Hook | Purpose |
|------|---------|
| `useToggle` | Toggle between two values (default: true/false) |
| `useGetIsMounted` | Returns function that checks if component is mounted |
| `useSafeSetState` | setState that no-ops if component unmounted |
| `useCountdown` | Count down to a timestamp, fires callbacks |
| `usePromise` | Wraps a promise with loading/error/result state |

```tsx
const [isOpen, toggleOpen] = useToggle(false)

const getIsMounted = useGetIsMounted()
useEffect(() => {
  fetchData().then(data => {
    if (getIsMounted()) setState(data) // safe — no memory leaks
  })
}, [])
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
