---
name: rooks-performance
description: Use when debouncing user input or callbacks, throttling scroll/resize event handlers, or delaying state updates for performance. Covers useDebounce, useDebounceFn, useDebouncedValue, useThrottle.
---

# Rooks — Performance & Optimization

Import: `import { useDebounce } from 'rooks'` (tree-shakeable)

## useDebounce
Executes a callback after a wait period, resetting on each call.

```tsx
useDebounce(callback: () => void, wait: number, deps: DependencyList): void

// Usage
const [search, setSearch] = useState('')
useDebounce(() => { fetchResults(search) }, 500, [search])
```

> Full API → `references/hooks/useDebounce.md`

## useDebouncedValue
Returns a debounced copy of a value (reactive, not callback-based).

```tsx
const [debouncedValue] = useDebouncedValue<T>(value: T, wait: number): [T]

// Usage
const [query, setQuery] = useState('')
const [debouncedQuery] = useDebouncedValue(query, 300)
useEffect(() => { searchAPI(debouncedQuery) }, [debouncedQuery])
```

> Full API → `references/hooks/useDebouncedValue.md`

## useDebounceFn
Returns a debounced function — call it imperatively with arguments.

```tsx
const debouncedFn = useDebounceFn(fn: (...args: A) => R, wait: number): (...args: A) => void

// Usage
const debouncedSearch = useDebounceFn((term: string) => searchAPI(term), 400)
<input onChange={e => debouncedSearch(e.target.value)} />
```

> Full API → `references/hooks/useDebounceFn.md`

## useThrottle
Returns a throttled value — updates at most once per interval.

```tsx
const throttledValue = useThrottle<T>(value: T, ms: number): T

// Usage
const [scrollY, setScrollY] = useState(0)
const throttledScroll = useThrottle(scrollY, 100) // max 10 updates/sec
```

> Full API → `references/hooks/useThrottle.md`

## Choosing between them

| Need | Hook |
|------|------|
| Delay an API call after typing stops | `useDebounce` or `useDebouncedValue` |
| Pass debounced function as event handler | `useDebounceFn` |
| Limit scroll/resize update frequency | `useThrottle` |
| Reactive value (pass to query key) | `useDebouncedValue` |

## Gotchas
- Don't use `useThrottle` for one-shot events (form submit, button click) — use `useDebounceFn`
- `useDebounce` reruns when any dep changes — keep dep arrays minimal
- All hooks are SSR-safe
