# Rooks Plugin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `rooks` plugin — a standalone Claude Code plugin with an aggressive orchestrator, 9 category skills, ~80 per-hook reference docs, and a premium-web bridge.

**Architecture:** Orchestrator SKILL.md intercepts before custom React hook writing and routes to one of 9 category skills. Category skills embed quick-reference usage inline and link to per-hook reference docs for full API details. No MCP server — pure skill + reference content.

**Tech Stack:** Markdown skill files, YAML frontmatter, plugin.json, marketplace.json

---

## File Map

**New files:**
- `plugins/rooks/.claude-plugin/plugin.json`
- `plugins/rooks/skills/rooks/SKILL.md` — orchestrator
- `plugins/rooks/skills/rooks-performance/SKILL.md`
- `plugins/rooks/skills/rooks-state/SKILL.md`
- `plugins/rooks/skills/rooks-effects/SKILL.md`
- `plugins/rooks/skills/rooks-events/SKILL.md`
- `plugins/rooks/skills/rooks-keyboard/SKILL.md`
- `plugins/rooks/skills/rooks-dom/SKILL.md`
- `plugins/rooks/skills/rooks-browser/SKILL.md`
- `plugins/rooks/skills/rooks-refs/SKILL.md`
- `plugins/rooks/skills/rooks-animation/SKILL.md`
- `plugins/rooks/references/hooks/*.md` — ~80 files, one per hook

**Modified files:**
- `.claude-plugin/marketplace.json` — add rooks entry
- `plugins/premium-web/skills/premium-web/SKILL.md` — add rooks to step 10

---

## Task 1: Plugin Scaffolding

**Files:**
- Create: `plugins/rooks/.claude-plugin/plugin.json`
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Create plugin.json**

```json
{
  "name": "rooks",
  "description": "Comprehensive skills for the Rooks React hooks library — orchestrator checks Rooks before writing custom hooks",
  "version": "1.0.0",
  "author": {
    "name": "feeling-mindful",
    "url": "https://github.com/feeling-mindful"
  },
  "homepage": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "repository": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "keywords": ["react", "hooks", "rooks", "debounce", "state", "events", "performance"],
  "license": "MIT"
}
```

- [ ] **Step 2: Register in marketplace.json**

Add to the `plugins` array in `.claude-plugin/marketplace.json`:

```json
{
  "name": "rooks",
  "source": "./plugins/rooks",
  "description": "Comprehensive skills for the Rooks React hooks library — intercepts custom hook writing and routes to the right Rooks hook",
  "version": "1.0.0",
  "category": "web",
  "keywords": ["react", "hooks", "rooks", "debounce", "state", "events", "performance"]
}
```

- [ ] **Step 3: Commit**

```bash
git add plugins/rooks/.claude-plugin/plugin.json .claude-plugin/marketplace.json
git commit -m "feat(rooks): scaffold plugin and register in marketplace"
```

---

## Task 2: Orchestrator Skill

**Files:**
- Create: `plugins/rooks/skills/rooks/SKILL.md`

- [ ] **Step 1: Create orchestrator SKILL.md**

```markdown
---
name: rooks
description: Use when about to write a custom React hook, using useEffect for side effects, managing localStorage/sessionStorage, debouncing/throttling, tracking window size or scroll, handling keyboard events, managing complex state (arrays, maps, queues), or any common React utility pattern. Check Rooks before writing custom solutions.
---

# Rooks Orchestrator

**Purpose:** Prevent redundant custom React hook implementations. Rooks has already solved ~80 common patterns. Check here before writing custom hooks.

## Step 1: Check if Rooks is installed

```bash
grep '"rooks"' package.json
```

If absent: `npm install rooks` (or `pnpm add rooks` / `yarn add rooks`)

## Step 2: Map the problem to a hook

| Problem | Invoke | Key hooks |
|---------|--------|-----------|
| Debounce input, throttle handlers | `rooks-performance` | `useDebounce`, `useDebounceFn`, `useDebouncedValue`, `useThrottle` |
| localStorage, sessionStorage, persisted state | `rooks-state` | `useLocalstorageState`, `useSessionstorageState` |
| Window size, scroll position, media query | `rooks-dom` | `useWindowSize`, `useWindowScrollPosition`, `useMediaMatch` |
| Keyboard shortcuts, key combos, key events | `rooks-keyboard` | `useKey`, `useKeyBindings`, `useKeys` |
| Click outside, hover, long press, drag-drop | `rooks-events` | `useOutsideClickRef`, `useOnHoverRef`, `useOnLongPress`, `useIsDroppingFiles` |
| Async useEffect, mount/unmount lifecycle | `rooks-effects` | `useAsyncEffect`, `useDidMount`, `useWillUnmount`, `useDeepCompareEffect` |
| Array/map/queue/counter state | `rooks-state` | `useArrayState`, `useMapState`, `useQueueState`, `useCounter` |
| Stale closure, fresh ref | `rooks-refs` | `useFreshRef`, `useFreshCallback`, `useForkRef`, `useMergeRefs` |
| Viewport/intersection detection | `rooks-dom` | `useInViewRef`, `useIntersectionObserverRef` |
| requestAnimationFrame, interval, timeout | `rooks-animation` | `useRaf`, `useIntervalWhen`, `useTimeoutWhen` |
| Toggle, undo state, previous value | `rooks-state` | `useToggle`, `useUndoState`, `usePreviousDifferent` |
| Geolocation, online status, browser APIs | `rooks-browser` | `useGeolocation`, `useOnline`, `useSpeech`, `useVibrate` |
| Element dimensions, resize | `rooks-dom` | `useDimensionsRef`, `useResizeObserverRef` |
| Focus management | `rooks-events` | `useFocus`, `useFocusWithin` |
| Combining/forking refs | `rooks-refs` | `useForkRef`, `useMergeRefs` |

## Step 3: Invoke the category skill

Route to the matching category skill. If multiple categories apply, invoke the most specific one first.

## Step 4: Fallback

If no Rooks hook fits the problem, say so explicitly: *"Rooks doesn't have a hook for [X]. Proceeding with custom implementation."* Then implement normally.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/rooks/skills/rooks/SKILL.md
git commit -m "feat(rooks): add orchestrator skill"
```

---

## Task 3: rooks-performance Skill

**Files:**
- Create: `plugins/rooks/skills/rooks-performance/SKILL.md`

- [ ] **Step 1: Create SKILL.md**

```markdown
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
```

- [ ] **Step 2: Commit**

```bash
git add plugins/rooks/skills/rooks-performance/SKILL.md
git commit -m "feat(rooks): add rooks-performance skill"
```

---

## Task 4: rooks-performance Reference Docs

**Files:**
- Create: `plugins/rooks/references/hooks/useDebounce.md`
- Create: `plugins/rooks/references/hooks/useDebouncedValue.md`
- Create: `plugins/rooks/references/hooks/useDebounceFn.md`
- Create: `plugins/rooks/references/hooks/useThrottle.md`

Each reference doc follows this template:

```markdown
# <hookName>

**Purpose:** <one sentence>

**Import:** `import { <hookName> } from 'rooks'`

**Signature:**
\```tsx
<full TypeScript signature>
\```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| ... | ... | ... |

**Returns:** <what it returns>

**Example:**
\```tsx
<10-15 line working example>
\```

**When to use:**
- <bullet 1>
- <bullet 2>

**Gotchas:**
- <common mistake or SSR note>
```

- [ ] **Step 1: Create useDebounce.md**

```markdown
# useDebounce

**Purpose:** Runs a callback after a specified wait period, resetting the timer on every dependency change.

**Import:** `import { useDebounce } from 'rooks'`

**Signature:**
```tsx
function useDebounce(
  callback: () => void,
  wait: number,
  deps: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `() => void` | Function to call after the wait period |
| wait | `number` | Milliseconds to wait before calling callback |
| deps | `DependencyList` | Re-debounces when any dep changes |

**Returns:** `void`

**Example:**
```tsx
import { useDebounce } from 'rooks'
import { useState } from 'react'

function SearchInput() {
  const [query, setQuery] = useState('')

  useDebounce(() => {
    if (query) fetchSearchResults(query)
  }, 500, [query])

  return <input value={query} onChange={e => setQuery(e.target.value)} />
}
```

**When to use:**
- Delaying an API call until the user stops typing
- Debouncing any side effect that depends on rapidly changing state
- When you don't need the debounced function reference (use `useDebounceFn` if you do)

**Gotchas:**
- The callback must be stable or wrapped in useCallback if it closes over external values not in deps
- Runs immediately on mount if deps are already set — add a `useDidMount` gate if needed
```

- [ ] **Step 2: Create useDebouncedValue.md**

```markdown
# useDebouncedValue

**Purpose:** Returns a debounced copy of a value that only updates after a quiet period.

**Import:** `import { useDebouncedValue } from 'rooks'`

**Signature:**
```tsx
function useDebouncedValue<T>(value: T, wait: number): [T]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to debounce |
| wait | `number` | Milliseconds to wait before updating the debounced value |

**Returns:** `[T]` — tuple containing the debounced value

**Example:**
```tsx
import { useDebouncedValue } from 'rooks'
import { useState, useEffect } from 'react'

function Search() {
  const [query, setQuery] = useState('')
  const [debouncedQuery] = useDebouncedValue(query, 300)

  useEffect(() => {
    if (debouncedQuery) searchAPI(debouncedQuery)
  }, [debouncedQuery])

  return <input value={query} onChange={e => setQuery(e.target.value)} />
}
```

**When to use:**
- Passing a debounced value to a React Query / SWR query key
- Any scenario where you need the debounced value reactively rather than in a callback

**Gotchas:**
- Prefer this over `useDebounce` when passing the debounced value to TanStack Query's `queryKey`
- The returned value is the previous value until the wait expires — handle loading states accordingly
```

- [ ] **Step 3: Create useDebounceFn.md**

```markdown
# useDebounceFn

**Purpose:** Returns a debounced version of a function that can be called imperatively with arguments.

**Import:** `import { useDebounceFn } from 'rooks'`

**Signature:**
```tsx
function useDebounceFn<A extends unknown[], R>(
  fn: (...args: A) => R,
  wait: number
): (...args: A) => void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| fn | `(...args: A) => R` | The function to debounce |
| wait | `number` | Milliseconds to delay |

**Returns:** A debounced version of `fn` — same argument signature, returns void

**Example:**
```tsx
import { useDebounceFn } from 'rooks'

function SearchInput() {
  const debouncedSearch = useDebounceFn((term: string) => {
    searchAPI(term)
  }, 400)

  return (
    <input
      onChange={e => debouncedSearch(e.target.value)}
      placeholder="Search..."
    />
  )
}
```

**When to use:**
- When you need to pass a debounced function as an event handler prop
- When the debounced function takes arguments (unlike `useDebounce`)
- Debouncing form field `onChange` handlers

**Gotchas:**
- The returned function reference is stable across renders — safe to pass as a prop without useMemo
- Does not return the wrapped function's return value (returns void)
```

- [ ] **Step 4: Create useThrottle.md**

```markdown
# useThrottle

**Purpose:** Returns a throttled copy of a value that updates at most once per interval.

**Import:** `import { useThrottle } from 'rooks'`

**Signature:**
```tsx
function useThrottle<T>(value: T, ms: number): T
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to throttle |
| ms | `number` | Minimum milliseconds between updates |

**Returns:** `T` — the throttled value

**Example:**
```tsx
import { useThrottle } from 'rooks'
import { useState } from 'react'

function ScrollTracker() {
  const [scrollY, setScrollY] = useState(0)
  const throttledScrollY = useThrottle(scrollY, 100)

  useOnWindowScroll(() => setScrollY(window.scrollY))

  return <div>Scroll position: {throttledScrollY}px</div>
}
```

**When to use:**
- Limiting re-renders triggered by high-frequency events (scroll, mousemove, resize)
- When you want the value to update continuously but at a controlled rate

**Gotchas:**
- Use `useDebounceFn` for one-shot events (button clicks, form submits) — throttle is for continuous streams
- The first update passes through immediately; subsequent updates are limited by `ms`
```

- [ ] **Step 5: Commit**

```bash
git add plugins/rooks/references/hooks/useDebounce.md \
        plugins/rooks/references/hooks/useDebouncedValue.md \
        plugins/rooks/references/hooks/useDebounceFn.md \
        plugins/rooks/references/hooks/useThrottle.md
git commit -m "feat(rooks): add performance hook reference docs"
```

---

## Task 5: rooks-state Skill

**Files:**
- Create: `plugins/rooks/skills/rooks-state/SKILL.md`

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-state
description: Use when managing complex React state: arrays, maps, queues, counters, localStorage/sessionStorage, selection lists, undo history, toggle state, or previous value tracking. Covers 18 hooks from rooks.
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
```

- [ ] **Step 2: Commit**

```bash
git add plugins/rooks/skills/rooks-state/SKILL.md
git commit -m "feat(rooks): add rooks-state skill"
```

---

## Task 6: rooks-state Reference Docs

**Files:** 18 files in `plugins/rooks/references/hooks/`

Use the reference doc template from Task 4. Create one file per hook with the data below.

- [ ] **Step 1: Create useLocalstorageState.md**

```markdown
# useLocalstorageState

**Purpose:** A drop-in replacement for `useState` that automatically syncs the value to localStorage.

**Import:** `import { useLocalstorageState } from 'rooks'`

**Signature:**
```tsx
function useLocalstorageState<T>(
  key: string,
  defaultValue?: T
): [T | null, Dispatch<SetStateAction<T>>, () => void]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| key | `string` | localStorage key |
| defaultValue | `T` (optional) | Initial value if key is absent |

**Returns:** `[value, setValue, removeItem]` — value is `null` if key absent and no default given

**Example:**
```tsx
import { useLocalstorageState } from 'rooks'

function ThemeToggle() {
  const [theme, setTheme, removeTheme] = useLocalstorageState('theme', 'light')

  return (
    <>
      <span>Current: {theme}</span>
      <button onClick={() => setTheme('dark')}>Dark</button>
      <button onClick={() => removeTheme()}>Reset</button>
    </>
  )
}
```

**When to use:**
- User preferences (theme, language, sidebar state) that should survive page refresh
- Any useState where persistence across sessions is wanted

**Gotchas:**
- SSR: returns `null` on server (localStorage is browser-only). Guard with `typeof window !== 'undefined'` or use with `useIsomorphicEffect`
- Stored as JSON — value must be serializable
- Multiple components using the same key will NOT sync in real-time (no cross-tab storage events). Use `useBroadcastChannel` for cross-tab sync
```

- [ ] **Step 2: Create useSessionstorageState.md**

```markdown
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
```

- [ ] **Step 3: Create useArrayState.md**

```markdown
# useArrayState

**Purpose:** Manages an array in state with built-in mutation methods (push, pop, filter, sort, etc.) that always produce a new array.

**Import:** `import { useArrayState } from 'rooks'`

**Signature:**
```tsx
function useArrayState<T>(
  initialValue: T[]
): [T[], UseArrayStateControls<T>]

interface UseArrayStateControls<T> {
  push: (...items: T[]) => void
  pop: () => void
  unshift: (...items: T[]) => void
  shift: () => void
  reverse: () => void
  sort: (compareFn?: (a: T, b: T) => number) => void
  clear: () => void
  removeAt: (index: number) => void
  insertAt: (index: number, item: T) => void
  updateAt: (index: number, item: T) => void
  replaceAt: (index: number, item: T) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `T[]` | Starting array |

**Returns:** `[array, controls]`

**Example:**
```tsx
import { useArrayState } from 'rooks'

function TodoList() {
  const [todos, { push, removeAt }] = useArrayState<string>([])

  return (
    <>
      {todos.map((t, i) => (
        <div key={i}>{t} <button onClick={() => removeAt(i)}>×</button></div>
      ))}
      <button onClick={() => push('New todo')}>Add</button>
    </>
  )
}
```

**When to use:**
- Lists that need frequent add/remove/reorder operations
- When you want to avoid manual spread operators for array mutations

**Gotchas:**
- All control methods produce new arrays (immutable) — safe for React reconciliation
- `removeAt` and `insertAt` are index-based — recalculate indices after mutations
```

- [ ] **Step 4: Create useCounter.md**

```markdown
# useCounter

**Purpose:** Manages a numeric counter with increment, decrement, and reset methods.

**Import:** `import { useCounter } from 'rooks'`

**Signature:**
```tsx
function useCounter(
  initialValue?: number
): [number, UseCounterControls]

interface UseCounterControls {
  increment: () => void
  decrement: () => void
  incrementBy: (amount: number) => void
  decrementBy: (amount: number) => void
  reset: () => void
  setValue: Dispatch<SetStateAction<number>>
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `number` (optional, default 0) | Starting value |

**Returns:** `[count, controls]`

**Example:**
```tsx
import { useCounter } from 'rooks'

function StepCounter() {
  const [count, { increment, decrement, reset }] = useCounter(0)
  return (
    <div>
      <button onClick={decrement}>−</button>
      <span>{count}</span>
      <button onClick={increment}>+</button>
      <button onClick={reset}>Reset</button>
    </div>
  )
}
```

**When to use:**
- Pagination, step wizards, quantity selectors
- Any numeric state that needs simple increment/decrement controls

**Gotchas:**
- No min/max clamping built in — add your own guard in the onClick if needed
```

- [ ] **Step 5: Create useToggle.md**

```markdown
# useToggle

**Purpose:** Toggles between two values (default true/false) with a single function call.

**Import:** `import { useToggle } from 'rooks'`

**Signature:**
```tsx
function useToggle<T = boolean>(
  initialValue?: T,
  alternateValue?: T
): [T, () => void]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `T` (optional, default `false`) | Starting value |
| alternateValue | `T` (optional, default `true`) | Value to toggle to |

**Returns:** `[value, toggle]`

**Example:**
```tsx
import { useToggle } from 'rooks'

function Modal() {
  const [isOpen, toggleOpen] = useToggle(false)
  return (
    <>
      <button onClick={toggleOpen}>Toggle modal</button>
      {isOpen && <div className="modal">...</div>}
    </>
  )
}
```

**When to use:**
- Modal open/close, sidebar expand/collapse, dark/light mode switch
- Any boolean state with a flip operation

**Gotchas:**
- Can toggle between non-boolean values: `useToggle('light', 'dark')`
```

- [ ] **Step 6: Create useUndoState.md**

```markdown
# useUndoState

**Purpose:** A drop-in replacement for `useState` with built-in undo/redo capability.

**Import:** `import { useUndoState } from 'rooks'`

**Signature:**
```tsx
function useUndoState<T>(
  defaultValue: T
): [T, Dispatch<SetStateAction<T>>, UndoStateControls<T>]

interface UndoStateControls<T> {
  undo: () => void
  redo: () => void
  past: T[]
  future: T[]
  canUndo: boolean
  canRedo: boolean
  reset: (value?: T) => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| defaultValue | `T` | Initial state value |

**Returns:** `[state, setState, controls]`

**Example:**
```tsx
import { useUndoState } from 'rooks'

function TextEditor() {
  const [text, setText, { undo, canUndo, redo, canRedo }] = useUndoState('')
  return (
    <>
      <textarea value={text} onChange={e => setText(e.target.value)} />
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
    </>
  )
}
```

**When to use:**
- Text editors, drawing apps, form builders — anything where undo is expected
- Complex state manipulation sequences

**Gotchas:**
- History grows unboundedly — add your own max-length trimming for large state
- Each `setState` call adds an entry to history — batch rapid changes if needed
```

- [ ] **Step 7: Create useMapState.md**

```markdown
# useMapState

**Purpose:** Manages a plain object (key-value map) in state with set/delete/clear methods.

**Import:** `import { useMapState } from 'rooks'`

**Signature:**
```tsx
function useMapState<T>(
  initialValue: Record<string, T>
): [Record<string, T>, UseMapStateControls<T>]

interface UseMapStateControls<T> {
  set: (key: string, value: T) => void
  setMultiple: (values: Record<string, T>) => void
  has: (key: string) => boolean
  delete: (key: string) => void
  deleteMultiple: (...keys: string[]) => void
  clear: () => void
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| initialValue | `Record<string, T>` | Starting map |

**Returns:** `[map, controls]`

**Example:**
```tsx
import { useMapState } from 'rooks'

function FormErrors() {
  const [errors, { set, delete: deleteError, clear }] = useMapState<string>({})

  return (
    <form onSubmit={() => {
      set('email', 'Invalid email')
      // later: deleteError('email')
    }}>
      {errors.email && <span>{errors.email}</span>}
    </form>
  )
}
```

**When to use:**
- Form validation errors keyed by field name
- Any state that needs key-based lookup with mutation methods

**Gotchas:**
- Keys are always strings. Use `useNativeMapState` if you need non-string keys
- `delete` is a reserved word in JS — destructure as `delete: deleteKey` or use `controls.delete(key)`
```

- [ ] **Step 8: Create remaining state hook reference docs**

Create the following files using the reference doc template. All hooks import from `'rooks'`.

**useQueueState.md**
- Purpose: Manages state as a FIFO queue with enqueue/dequeue operations
- Signature: `function useQueueState<T>(initialList: T[]): [T[], QueueStateControls<T>]`
- Controls: `enqueue(item)`, `dequeue()` (removes first), `peek()` (returns first without removing), `length`, `isEmpty`
- Gotcha: `dequeue()` returns the removed item; the array in state is always the remaining queue

**useSelectableList.md**
- Purpose: Manages single-item selection from a list (radio button pattern)
- Signature: `function useSelectableList<T>(list: T[], initialIndex?: number, allowUnselect?: boolean): [T | null, SelectableListControls<T>]`
- Controls: `matchSelection(index)` (check if selected), `toggleSelection(index)`, `updateSelection(index)`
- Gotcha: Returns `null` if nothing selected and `allowUnselect` is true

**useMultiSelectableList.md**
- Purpose: Manages multi-item selection from a list (checkbox pattern)
- Signature: `function useMultiSelectableList<T>(list: T[], initialIndices?: number[], allowUnselect?: boolean): [T[], MultiSelectableListControls<T>]`
- Controls: `matchSelection(index)`, `toggleSelection(index)`, `updateSelections(indices[])`
- Gotcha: Returns array of selected values (not indices)

**useSelect.md**
- Purpose: Select a value from an array by index, with next/previous navigation
- Signature: `function useSelect<T>(list: T[], initialIndex?: number): [T, SelectControls<T>]`
- Controls: `index`, `setIndex(n)`, `item` (current value)
- Gotcha: Does not wrap around — setIndex with out-of-bounds index is ignored

**useGetIsMounted.md**
- Purpose: Returns a function that checks whether the component is still mounted — prevents setState on unmounted components
- Signature: `function useGetIsMounted(): () => boolean`
- Example: `const getIsMounted = useGetIsMounted(); fetchData().then(d => { if (getIsMounted()) setState(d) })`
- Gotcha: The returned function is stable across renders — safe in closures

**useSafeSetState.md**
- Purpose: Returns a setState wrapper that silently no-ops if the component has unmounted
- Signature: `function useSafeSetState<T>(initialState: T): [T, Dispatch<SetStateAction<T>>]`
- Gotcha: Swallow-on-unmount is the right behavior for async data loading; for other cases, prefer explicit `getIsMounted()` check

**useNativeMapState.md**
- Purpose: Manages an ES6 `Map()` object in state
- Signature: `function useNativeMapState<K, V>(initialValue?: Map<K, V>): [Map<K, V>, NativeMapControls<K, V>]`
- Controls: `set(key, value)`, `delete(key)`, `clear()`, `has(key)`, `get(key)`
- Gotcha: Use when keys are non-strings (numbers, objects). For string keys, `useMapState` is simpler

**usePreviousDifferent.md**
- Purpose: Returns the last value that was different from the current value
- Signature: `function usePreviousDifferent<T>(value: T): T | null`
- Gotcha: Returns `null` until a change has occurred

**usePreviousImmediate.md**
- Purpose: Returns the immediately previous value (even if same as current)
- Signature: `function usePreviousImmediate<T>(value: T): T | undefined`
- Gotcha: Returns `undefined` on first render

**usePromise.md**
- Purpose: Wraps a promise factory with loading/error/result state
- Signature: `function usePromise<T>(promiseFn: () => Promise<T>, defaultValue: T): { result: T, loading: boolean, error: Error | null }`
- Gotcha: Re-runs whenever the component mounts; does not re-run on dependency change — use TanStack Query for that

**useCountdown.md**
- Purpose: Counts down to a target timestamp, calling a callback each second
- Signature: `function useCountdown(endTime: number, options: { interval?: number, onEnd?: () => void }): number`
- Returns: remaining seconds
- Gotcha: `endTime` is a Unix timestamp in milliseconds (Date.now() format)

- [ ] **Step 9: Commit**

```bash
git add plugins/rooks/references/hooks/
git commit -m "feat(rooks): add state hook reference docs"
```

---

## Task 7: rooks-effects Skill

**Files:**
- Create: `plugins/rooks/skills/rooks-effects/SKILL.md`

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-effects
description: Use when writing useEffect for async operations, needing componentDidMount/WillUnmount lifecycle hooks, deep-comparing effect dependencies, running an effect exactly once when a condition becomes true, or avoiding useLayoutEffect/useEffect SSR mismatches.
---

# Rooks — Lifecycle & Effects

Import: `import { useAsyncEffect } from 'rooks'` (tree-shakeable)

## useAsyncEffect
Run async logic inside a useEffect safely.

```tsx
useAsyncEffect(callback: (signal: AbortSignal) => Promise<void>, deps: DependencyList): void

// Usage
useAsyncEffect(async (signal) => {
  const data = await fetchData()
  if (!signal.aborted) setState(data)
}, [id])
```

> Full API → `references/hooks/useAsyncEffect.md`

## useDeepCompareEffect
Like useEffect but uses deep equality for dependency comparison.

```tsx
useDeepCompareEffect(callback: EffectCallback, deps: DependencyList): void

// Usage — prevents re-running when object reference changes but value is same
useDeepCompareEffect(() => {
  processConfig(config)
}, [config]) // config = { theme: 'dark' } won't re-run if value unchanged
```

> Full API → `references/hooks/useDeepCompareEffect.md`

## Lifecycle Equivalents

| Hook | React class equivalent |
|------|----------------------|
| `useDidMount` | `componentDidMount` |
| `useDidUpdate` | `componentDidUpdate` |
| `useWillUnmount` | `componentWillUnmount` |

```tsx
useDidMount(() => { console.log('mounted') })
useWillUnmount(() => { cleanup() })
useDidUpdate(() => { console.log('updated') }, [dep])
```

## useEffectOnceWhen
Run an effect exactly once when a condition becomes true.

```tsx
useEffectOnceWhen(callback: () => void, condition: boolean): void

// Usage — fires once when user is authenticated
useEffectOnceWhen(() => { loadUserData(userId) }, isAuthenticated)
```

## useIsomorphicEffect
Resolves to `useLayoutEffect` in browser, `useEffect` on server — eliminates SSR warnings.

```tsx
useIsomorphicEffect(() => {
  // safe in Next.js / SSR
  measureDom()
}, [])
```

## useDocumentTitle
Set the document title declaratively.

```tsx
useDocumentTitle(title: string): void
useDocumentTitle(`${username}'s Profile`)
```

## useLifecycleLogger
Log lifecycle events to console (dev only).

```tsx
useLifecycleLogger(componentName: string, ...props: unknown[]): void
useLifecycleLogger('MyComponent', { id, name }) // logs mount/update/unmount
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Commit**

```bash
git add plugins/rooks/skills/rooks-effects/SKILL.md
git commit -m "feat(rooks): add rooks-effects skill"
```

---

## Task 8: rooks-effects Reference Docs

**Files:** 9 files in `plugins/rooks/references/hooks/`

- [ ] **Step 1: Create useAsyncEffect.md**

```markdown
# useAsyncEffect

**Purpose:** Run async logic inside a useEffect with built-in AbortSignal for cancellation.

**Import:** `import { useAsyncEffect } from 'rooks'`

**Signature:**
```tsx
function useAsyncEffect(
  callback: (signal: AbortSignal) => Promise<void | (() => void)>,
  deps: DependencyList
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| callback | `(signal: AbortSignal) => Promise<void>` | Async function — receives AbortSignal for cancellation |
| deps | `DependencyList` | Re-runs when deps change |

**Returns:** `void`

**Example:**
```tsx
import { useAsyncEffect } from 'rooks'

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState(null)

  useAsyncEffect(async (signal) => {
    const data = await fetchUser(userId)
    if (!signal.aborted) setUser(data)
  }, [userId])

  return user ? <div>{user.name}</div> : <span>Loading...</span>
}
```

**When to use:**
- Fetching data in a useEffect (prefer TanStack Query for complex cases)
- Any async side effect that should cancel on unmount or dep change

**Gotchas:**
- Always check `signal.aborted` before calling setState
- Does not handle loading/error state — manage those yourself or use TanStack Query
```

- [ ] **Step 2: Create remaining effects reference docs**

Create the following files using the reference doc template:

**useDeepCompareEffect.md**
- Purpose: Like `useEffect` but uses deep equality (not reference equality) for dependencies
- Signature: `function useDeepCompareEffect(callback: EffectCallback, deps: DependencyList): void`
- When to use: When deps are objects/arrays that change reference but not value on each render
- Gotcha: Slightly slower than useEffect due to deep comparison — only use when needed

**useDidMount.md**
- Purpose: Runs a callback once on component mount (componentDidMount equivalent)
- Signature: `function useDidMount(callback: () => void | (() => void)): void`
- Example: `useDidMount(() => { initAnalytics(); return () => cleanup() })`
- Gotcha: Callback can return a cleanup function that runs on unmount

**useDidUpdate.md**
- Purpose: Runs a callback on updates (skips first render — componentDidUpdate equivalent)
- Signature: `function useDidUpdate(callback: () => void, deps?: DependencyList): void`
- Gotcha: Does NOT run on mount — use `useEffect` if you need both mount and update

**useWillUnmount.md**
- Purpose: Runs a callback when the component unmounts (componentWillUnmount equivalent)
- Signature: `function useWillUnmount(callback: () => void): void`
- Example: `useWillUnmount(() => { subscription.unsubscribe() })`
- Gotcha: Callback is called with the values captured at mount time — use a ref if you need latest values

**useDocumentTitle.md**
- Purpose: Declaratively sets `document.title`
- Signature: `function useDocumentTitle(title: string): void`
- Gotcha: SSR-safe — no-ops on server. Does not restore previous title on unmount

**useEffectOnceWhen.md**
- Purpose: Runs a callback exactly once when a condition becomes true, then never again
- Signature: `function useEffectOnceWhen(callback: () => void, condition?: boolean): void`
- When to use: Fire a one-time effect when authentication completes, a feature flag loads, etc.
- Gotcha: If condition is true on mount, fires immediately on mount

**useIsomorphicEffect.md**
- Purpose: Uses `useLayoutEffect` in browser and `useEffect` on server to eliminate SSR hydration warnings
- Signature: `function useIsomorphicEffect(effect: EffectCallback, deps?: DependencyList): void`
- When to use: Any `useLayoutEffect` call in a Next.js / SSR project
- Gotcha: Drop-in replacement for `useLayoutEffect` — no behavior change in the browser

**useLifecycleLogger.md**
- Purpose: Logs mount, update (with changed props), and unmount events to console
- Signature: `function useLifecycleLogger(componentName: string, ...rest: unknown[]): void`
- When to use: Debugging unexpected re-renders during development
- Gotcha: Remove before production — each render logs to console

- [ ] **Step 3: Commit**

```bash
git add plugins/rooks/references/hooks/
git commit -m "feat(rooks): add effects hook reference docs"
```

---

## Task 9: rooks-events Skill

**Files:**
- Create: `plugins/rooks/skills/rooks-events/SKILL.md`

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-events
description: Use when attaching event listeners to document/window, detecting clicks outside an element, handling hover/long-press/drag-drop interactions, managing focus events, tracking document visibility, or detecting file drops.
---

# Rooks — Events

Import: `import { useOutsideClickRef } from 'rooks'` (tree-shakeable)

## Click & Tap

| Hook | Purpose |
|------|---------|
| `useOutsideClickRef` | Callback ref that fires on click outside |
| `useOutsideClick` | Same, but takes an existing ref |
| `useOnClickRef` | Callback ref for click/tap on element |

```tsx
// Dismiss modal on outside click
const [ref] = useOutsideClickRef(() => setOpen(false))
return <div ref={ref}><Modal /></div>
```

> Full API → `references/hooks/useOutsideClickRef.md`

## Hover & Press

| Hook | Purpose |
|------|---------|
| `useOnHoverRef` | Callback ref that fires on hover enter/leave |
| `useOnLongHover` | Fires after hovering for a duration |
| `useOnLongPress` | Fires after press held for a duration |

```tsx
const [ref] = useOnHoverRef(
  () => console.log('hovered'),
  () => console.log('left')
)
```

> Full API → `references/hooks/useOnHoverRef.md`

## Window Events

| Hook | Purpose |
|------|---------|
| `useOnWindowResize` | Callback on window resize |
| `useOnWindowScroll` | Callback on window scroll |
| `useWindowEventListener` | Generic window event listener |

```tsx
useOnWindowResize(() => setWidth(window.innerWidth))
```

## Document Events

| Hook | Purpose |
|------|---------|
| `useDocumentEventListener` | Generic document event listener |
| `useDocumentVisibilityState` | Returns 'visible'/'hidden' — fires on tab switch |
| `useWindowEventListener` | Typed window.addEventListener wrapper |

```tsx
const visibility = useDocumentVisibilityState()
useEffect(() => {
  if (visibility === 'hidden') pauseVideo()
}, [visibility])
```

## Focus

| Hook | Purpose |
|------|---------|
| `useFocus` | Focus/blur callbacks for the immediate element |
| `useFocusWithin` | Focus/blur callbacks for element or any descendant |

```tsx
const [isFocused, ref] = useFocus()
const [isFocusWithin, containerRef] = useFocusWithin()
```

## Drag & Drop

```tsx
const isDroppingFiles = useIsDroppingFiles()
// true when files are being dragged anywhere on page
return isDroppingFiles ? <DropZone highlighted /> : <DropZone />
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Commit**

```bash
git add plugins/rooks/skills/rooks-events/SKILL.md
git commit -m "feat(rooks): add rooks-events skill"
```

---

## Task 10: rooks-events Reference Docs

**Files:** 14 files in `plugins/rooks/references/hooks/`

- [ ] **Step 1: Create useOutsideClickRef.md**

```markdown
# useOutsideClickRef

**Purpose:** Returns a callback ref that fires a handler whenever the user clicks outside the attached element.

**Import:** `import { useOutsideClickRef } from 'rooks'`

**Signature:**
```tsx
function useOutsideClickRef(
  handler: (event: MouseEvent) => void,
  when?: boolean
): [RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| handler | `(event: MouseEvent) => void` | Called on outside click |
| when | `boolean` (optional, default `true`) | Disable listener when false |

**Returns:** `[ref]` — attach to the element to monitor

**Example:**
```tsx
import { useOutsideClickRef } from 'rooks'

function Dropdown({ onClose }: { onClose: () => void }) {
  const [ref] = useOutsideClickRef(onClose)
  return <div ref={ref} className="dropdown">...</div>
}
```

**When to use:**
- Dismissing dropdowns, modals, tooltips, popovers on outside click
- Any "click away to close" interaction

**Gotchas:**
- Uses a callback ref (not `useRef`) — works with conditional rendering
- Pass `when={isOpen}` to only listen when the element is visible, saving event listener overhead
- Does not fire on right-click (mousedown with button !== 0)
```

- [ ] **Step 2: Create remaining events reference docs**

Create the following files using the reference doc template:

**useOutsideClick.md**
- Purpose: Like `useOutsideClickRef` but takes an existing `RefObject<HTMLElement>` instead of creating one
- Signature: `function useOutsideClick(ref: RefObject<HTMLElement>, handler: (event: MouseEvent) => void, when?: boolean): void`
- When to use: When you already have a ref on the element for other purposes
- Gotcha: Ref must be attached to a DOM element before the click fires — attach before mount

**useOnClickRef.md**
- Purpose: Returns a callback ref that fires on click/tap
- Signature: `function useOnClickRef(handler: (event: MouseEvent | TouchEvent) => void): [RefCallback<HTMLElement>]`
- When to use: When you want click handling without an onClick prop (e.g., on a third-party component that forwards refs)

**useOnHoverRef.md**
- Purpose: Returns a callback ref that fires callbacks on mouse enter and mouse leave
- Signature: `function useOnHoverRef(onEnter: () => void, onLeave: () => void): [RefCallback<HTMLElement>]`
- Gotcha: Uses mouseenter/mouseleave (not mouseover/mouseout) — does not bubble

**useOnLongHover.md**
- Purpose: Fires a callback after the element has been hovered for a specified duration
- Signature: `function useOnLongHover(ref: RefObject<HTMLElement>, handler: () => void, options?: { delay?: number }): void`
- When to use: Tooltip delays, preview-on-hover patterns
- Gotcha: Default delay is 500ms

**useOnLongPress.md**
- Purpose: Fires a callback after a press (mouse or touch) is held for a duration
- Signature: `function useOnLongPress(ref: RefObject<HTMLElement>, handler: () => void, options?: { delay?: number }): void`
- When to use: Mobile long-press context menus, hold-to-delete patterns
- Gotcha: Default delay is 300ms. Fires on both mouse and touch events

**useOnWindowResize.md**
- Purpose: Calls a handler whenever the window is resized
- Signature: `function useOnWindowResize(handler: (event: UIEvent) => void): void`
- When to use: Updating layout calculations, chart resizing
- Gotcha: Fires rapidly during drag-resize — consider wrapping handler with `useThrottle` or `useDebounceFn`

**useOnWindowScroll.md**
- Purpose: Calls a handler whenever the window scrolls
- Signature: `function useOnWindowScroll(handler: (event: Event) => void): void`
- When to use: Sticky headers, scroll-progress indicators
- Gotcha: Fires on every scroll frame — throttle the handler for expensive operations

**useWindowEventListener.md**
- Purpose: Typed wrapper for `window.addEventListener` with automatic cleanup
- Signature: `function useWindowEventListener(eventName: string, handler: EventListener, options?: AddEventListenerOptions): void`
- Gotcha: Removes listener on unmount automatically

**useDocumentEventListener.md**
- Purpose: Typed wrapper for `document.addEventListener` with automatic cleanup
- Signature: `function useDocumentEventListener(eventName: string, handler: EventListener, options?: AddEventListenerOptions): void`
- Gotcha: Prefer specific hooks (useKey, useOutsideClickRef) where available

**useDocumentVisibilityState.md**
- Purpose: Returns the current document visibility state ('visible' | 'hidden') and updates when the tab is switched
- Signature: `function useDocumentVisibilityState(): DocumentVisibilityState`
- When to use: Pausing video/audio when tab is hidden, pausing timers, analytics
- Gotcha: SSR returns 'visible' (document not available on server)

**useFocus.md**
- Purpose: Returns whether the attached element has focus, and the element ref
- Signature: `function useFocus(): [boolean, RefObject<HTMLElement>]`
- Example: `const [isFocused, ref] = useFocus(); return <input ref={ref} className={isFocused ? 'active' : ''} />`

**useFocusWithin.md**
- Purpose: Returns true if the attached element or any of its descendants has focus
- Signature: `function useFocusWithin(): [boolean, RefObject<HTMLElement>]`
- When to use: Highlighting form containers on focus, showing contextual toolbars
- Gotcha: Fires on any focus change within the subtree — more broadly scoped than `useFocus`

**useIsDroppingFiles.md**
- Purpose: Returns true when files are actively being dragged anywhere on the page
- Signature: `function useIsDroppingFiles(): boolean`
- When to use: Highlighting drop zones globally when a drag starts
- Gotcha: Returns true for any file drag on the page, not just over a specific element

- [ ] **Step 3: Commit**

```bash
git add plugins/rooks/references/hooks/
git commit -m "feat(rooks): add events hook reference docs"
```

---

## Task 11: rooks-keyboard Skill + Reference Docs

**Files:**
- Create: `plugins/rooks/skills/rooks-keyboard/SKILL.md`
- Create: 5 reference docs

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-keyboard
description: Use when handling keyboard shortcuts, key press/up/down events, key combination detection, binding multiple keys to callbacks, or managing controlled text input state in React.
---

# Rooks — Keyboard & Input

Import: `import { useKey } from 'rooks'` (tree-shakeable)

## useKey
Fire callbacks on keypress/keydown/keyup for specific keys.

```tsx
useKey(keys: string | string[], handler: (e: KeyboardEvent) => void, options?: UseKeyOptions): void

// Usage
useKey(['Escape'], () => closeModal())
useKey(['s'], (e) => { e.preventDefault(); save() }, { when: isEditing })
```

## useKeys
Fire a callback when ALL specified keys are pressed simultaneously.

```tsx
useKeys(keys: string[], handler: (e: KeyboardEvent) => void): void

// Ctrl+S
useKeys(['Control', 's'], (e) => { e.preventDefault(); save() })
```

## useKeyBindings
Bind multiple key combinations each to their own callback.

```tsx
useKeyBindings({ 'Escape': () => close(), 'Enter': () => confirm() })
```

## useKeyRef
Like `useKey` but scoped to a specific element via ref (not document-wide).

```tsx
const [ref] = useKeyRef(['Enter'], () => submit())
return <input ref={ref} />
```

## useInput
Controlled input hook — manages value, onChange, and reset.

```tsx
const [value, { onChange, reset, setValue }] = useInput('')
return <input value={value} onChange={onChange} />
```

## Choosing between them

| Need | Hook |
|------|------|
| Single key, document-wide | `useKey` |
| Key combination (Ctrl+K) | `useKeys` |
| Multiple shortcuts in one call | `useKeyBindings` |
| Scoped to one element | `useKeyRef` |
| Controlled input state | `useInput` |

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Create useKey.md**

```markdown
# useKey

**Purpose:** Attaches a keypress/keydown/keyup handler for specific keys at the document level.

**Import:** `import { useKey } from 'rooks'`

**Signature:**
```tsx
function useKey(
  keys: string | string[],
  handler: (event: KeyboardEvent) => void,
  options?: {
    when?: boolean
    eventTypes?: Array<'keydown' | 'keypress' | 'keyup'>
    target?: RefObject<HTMLElement> | HTMLElement | null
  }
): void
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| keys | `string \| string[]` | Key names (`'Escape'`, `'Enter'`, `'ArrowUp'`, etc.) |
| handler | `(event: KeyboardEvent) => void` | Called when key is pressed |
| options.when | `boolean` | Disable listener when false |
| options.eventTypes | `string[]` | Default: `['keydown']` |
| options.target | `RefObject` | Scope to element (default: document) |

**Returns:** `void`

**Example:**
```tsx
import { useKey } from 'rooks'

function Modal({ onClose }: { onClose: () => void }) {
  useKey(['Escape'], onClose, { when: true })
  return <div className="modal">...</div>
}
```

**When to use:**
- Keyboard accessibility — close on Escape, submit on Enter
- Global keyboard shortcuts

**Gotchas:**
- Key names follow the `KeyboardEvent.key` spec (e.g., `'Escape'` not `'esc'`, `'ArrowUp'` not `'up'`)
- Use `options.when` to disable in text inputs to avoid conflicts
```

- [ ] **Step 3: Create remaining keyboard reference docs**

**useKeys.md**
- Purpose: Fires a callback only when ALL specified keys are pressed simultaneously
- Signature: `function useKeys(keys: string[], handler: (e: KeyboardEvent) => void): void`
- Example: `useKeys(['Control', 's'], (e) => { e.preventDefault(); save() })`
- Gotcha: Key names are case-sensitive (`'Control'` not `'ctrl'`)

**useKeyBindings.md**
- Purpose: Bind multiple key → callback pairs in a single call
- Signature: `function useKeyBindings(bindings: Record<string, () => void>): void`
- Example: `useKeyBindings({ 'Escape': close, 'Enter': confirm, 'ArrowDown': next })`
- Gotcha: Calls matching handler for any key in the map on keydown — all listeners are document-level

**useKeyRef.md**
- Purpose: Like `useKey` but scoped to a specific DOM element — returns a callback ref
- Signature: `function useKeyRef(keys: string | string[], handler: (e: KeyboardEvent) => void): [RefCallback<HTMLElement>]`
- When to use: Input fields where you want Enter to submit without triggering document-wide handlers
- Gotcha: Listener fires only when the element or a descendant has focus

**useInput.md**
- Purpose: Manages controlled input state (value + onChange + reset)
- Signature: `function useInput(initialValue?: string): [string, UseInputControls]` where controls = `{ onChange: ChangeEventHandler, reset: () => void, setValue: Dispatch<SetStateAction<string>> }`
- Example: `const [name, { onChange, reset }] = useInput(''); return <input value={name} onChange={onChange} />`
- Gotcha: Typed for string inputs only — use useState for numeric or other input types

- [ ] **Step 4: Commit**

```bash
git add plugins/rooks/skills/rooks-keyboard/SKILL.md \
        plugins/rooks/references/hooks/useKey.md \
        plugins/rooks/references/hooks/useKeys.md \
        plugins/rooks/references/hooks/useKeyBindings.md \
        plugins/rooks/references/hooks/useKeyRef.md \
        plugins/rooks/references/hooks/useInput.md
git commit -m "feat(rooks): add rooks-keyboard skill and reference docs"
```

---

## Task 12: rooks-dom Skill + Reference Docs

**Files:**
- Create: `plugins/rooks/skills/rooks-dom/SKILL.md`
- Create: 10 reference docs

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-dom
description: Use when reading window dimensions, tracking scroll position, detecting element entry into the viewport, measuring element size, matching media queries, tracking mouse position, managing fullscreen, or observing DOM mutations.
---

# Rooks — DOM & Visibility

Import: `import { useWindowSize } from 'rooks'` (tree-shakeable)

## Window

| Hook | Returns |
|------|---------|
| `useWindowSize` | `{ innerWidth, innerHeight, outerWidth, outerHeight }` |
| `useWindowScrollPosition` | `{ scrollX, scrollY }` |

```tsx
const { innerWidth, innerHeight } = useWindowSize()
const { scrollY } = useWindowScrollPosition()
```

## Viewport Detection

| Hook | Purpose |
|------|---------|
| `useInViewRef` | Simple boolean — is element in viewport? |
| `useIntersectionObserverRef` | Full IntersectionObserver control |

```tsx
const [inView, ref] = useInViewRef()
return <div ref={ref}>{inView ? <LazyContent /> : null}</div>
```

## Element Measurement

| Hook | Purpose |
|------|---------|
| `useDimensionsRef` | Returns `{ width, height, top, left, ...}` of element |
| `useMutationObserverRef` | Fires on DOM mutations (child/attribute changes) |
| `useMutationObserver` | Same but takes an existing ref |

```tsx
const [dimensions, ref] = useDimensionsRef()
// dimensions: DOMRect { width, height, top, left, right, bottom }
```

## Media & Display

| Hook | Purpose |
|------|---------|
| `useMediaMatch` | Boolean — does a media query currently match? |
| `useFullscreen` | Enter/exit fullscreen for an element |

```tsx
const isMobile = useMediaMatch('(max-width: 768px)')
const [isFullscreen, { request, exit }] = useFullscreen()
```

## Mouse

```tsx
const { x, y } = useMouse() // mouse position relative to viewport
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Create useWindowSize.md**

```markdown
# useWindowSize

**Purpose:** Returns the current window dimensions, updating on resize.

**Import:** `import { useWindowSize } from 'rooks'`

**Signature:**
```tsx
function useWindowSize(): {
  innerWidth: number | undefined
  innerHeight: number | undefined
  outerWidth: number | undefined
  outerHeight: number | undefined
}
```

**Returns:** Window dimension values (undefined during SSR)

**Example:**
```tsx
import { useWindowSize } from 'rooks'

function ResponsiveLayout() {
  const { innerWidth } = useWindowSize()
  const isMobile = innerWidth != null && innerWidth < 768

  return isMobile ? <MobileLayout /> : <DesktopLayout />
}
```

**When to use:**
- Responsive logic that can't be done with CSS alone
- Dynamic canvas/chart sizing
- Conditional rendering based on viewport size

**Gotchas:**
- Returns `undefined` on SSR — guard with `!= null` before comparisons
- Prefer CSS media queries over this hook when possible — less re-rendering
- Updates on every resize event — consider pairing with `useThrottle` for expensive consumers
```

- [ ] **Step 3: Create useInViewRef.md**

```markdown
# useInViewRef

**Purpose:** Returns a callback ref and a boolean indicating whether the element is currently visible in the viewport.

**Import:** `import { useInViewRef } from 'rooks'`

**Signature:**
```tsx
function useInViewRef(
  options?: IntersectionObserverInit,
  when?: boolean
): [boolean, RefCallback<HTMLElement>]
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| options | `IntersectionObserverInit` (optional) | threshold, rootMargin, root |
| when | `boolean` (optional, default `true`) | Disable observer when false |

**Returns:** `[isInView, ref]`

**Example:**
```tsx
import { useInViewRef } from 'rooks'

function LazySection() {
  const [inView, ref] = useInViewRef({ threshold: 0.1 })

  return (
    <section ref={ref}>
      {inView ? <ExpensiveContent /> : <Placeholder />}
    </section>
  )
}
```

**When to use:**
- Lazy loading images or heavy components
- Triggering animations when elements scroll into view
- Infinite scroll triggers

**Gotchas:**
- `threshold: 0` (default) means any pixel visible triggers true — use `threshold: 0.5` for "half visible"
- `rootMargin: '0px 0px -100px 0px'` delays trigger until element is 100px into viewport
```

- [ ] **Step 4: Create remaining DOM reference docs**

**useWindowScrollPosition.md**
- Purpose: Returns `{ scrollX, scrollY }` — current window scroll position, updates on scroll
- Signature: `function useWindowScrollPosition(): { scrollX: number, scrollY: number }`
- Gotcha: Updates on every scroll frame — wrap consumer logic with `useThrottle` for expensive operations. Returns `{ scrollX: 0, scrollY: 0 }` on SSR

**useDimensionsRef.md**
- Purpose: Returns a callback ref and the DOMRect of the attached element, updating on resize
- Signature: `function useDimensionsRef(): [DOMRect | undefined, RefCallback<HTMLElement>]`
- Example: `const [dims, ref] = useDimensionsRef(); return <div ref={ref}>Width: {dims?.width}</div>`
- Gotcha: Uses ResizeObserver internally — returns undefined until element mounts

**useMediaMatch.md**
- Purpose: Returns a boolean indicating whether a CSS media query currently matches
- Signature: `function useMediaMatch(query: string): boolean`
- Example: `const isLandscape = useMediaMatch('(orientation: landscape)')`
- Gotcha: Returns `false` on SSR — guard SSR-sensitive rendering with a `useIsomorphicEffect`

**useFullscreen.md**
- Purpose: Manages the Fullscreen API for a given element
- Signature: `function useFullscreen(): [boolean, { request: (ref: RefObject<HTMLElement>) => void, exit: () => void }]`
- Example: `const [isFs, { request, exit }] = useFullscreen(); <button onClick={() => request(videoRef)}>Fullscreen</button>`
- Gotcha: Fullscreen must be triggered by a user gesture — cannot call on mount

**useMouse.md**
- Purpose: Tracks the current mouse position relative to the viewport
- Signature: `function useMouse(): { x: number | null, y: number | null }`
- Gotcha: Returns `null` until first mousemove — guard before use. Fires on every mousemove; throttle for expensive consumers

**useIntersectionObserverRef.md**
- Purpose: Full IntersectionObserver control — returns a callback ref and the full IntersectionObserverEntry
- Signature: `function useIntersectionObserverRef(callback: IntersectionObserverCallback, options?: IntersectionObserverInit): [RefCallback<HTMLElement>]`
- When to use: When you need the full IntersectionObserverEntry (e.g., intersection ratio, bounding rect) vs. the simple boolean from `useInViewRef`

**useMutationObserver.md**
- Purpose: Observes DOM mutations on a referenced element using MutationObserver
- Signature: `function useMutationObserver(ref: RefObject<HTMLElement>, callback: MutationCallback, options?: MutationObserverInit): void`
- Gotcha: Don't mutate the observed element inside the callback — infinite loop

**useMutationObserverRef.md**
- Purpose: Same as `useMutationObserver` but returns a callback ref instead of taking an existing ref
- Signature: `function useMutationObserverRef(callback: MutationCallback, options?: MutationObserverInit): [RefCallback<HTMLElement>]`

- [ ] **Step 5: Commit**

```bash
git add plugins/rooks/skills/rooks-dom/SKILL.md \
        plugins/rooks/references/hooks/useWindowSize.md \
        plugins/rooks/references/hooks/useInViewRef.md \
        plugins/rooks/references/hooks/useWindowScrollPosition.md \
        plugins/rooks/references/hooks/useDimensionsRef.md \
        plugins/rooks/references/hooks/useMediaMatch.md \
        plugins/rooks/references/hooks/useFullscreen.md \
        plugins/rooks/references/hooks/useMouse.md \
        plugins/rooks/references/hooks/useIntersectionObserverRef.md \
        plugins/rooks/references/hooks/useMutationObserver.md \
        plugins/rooks/references/hooks/useMutationObserverRef.md
git commit -m "feat(rooks): add rooks-dom skill and reference docs"
```

---

## Task 13: rooks-browser Skill + Reference Docs

**Files:**
- Create: `plugins/rooks/skills/rooks-browser/SKILL.md`
- Create: 11 reference docs

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-browser
description: Use when accessing browser APIs: geolocation, online/offline status, speech synthesis, device vibration, device orientation, navigator language, idle detection, screen details, web locks, broadcast channel, or picture-in-picture.
---

# Rooks — Browser APIs

Import: `import { useOnline } from 'rooks'` (tree-shakeable)

## Network & Connectivity

```tsx
const isOnline = useOnline() // true/false, updates on network change
```

## Geolocation

```tsx
const { position, error } = useGeolocation({ enableHighAccuracy: true })
// position: GeolocationPosition | null
```

## Language & Locale

```tsx
const language = useNavigatorLanguage() // e.g. 'en-US'
```

## Device & Sensors

| Hook | Purpose |
|------|---------|
| `useOrientation` | Device orientation (portrait/landscape + angle) |
| `useVibrate` | Trigger device vibration pattern |

## Speech

```tsx
const { speak, cancel, speaking } = useSpeech({ text: 'Hello', lang: 'en-US' })
```

## Advanced Browser APIs

| Hook | Purpose |
|------|---------|
| `useIdleDetectionApi` | Detect when user is idle (with polyfill) |
| `useScreenDetailsApi` | Multi-monitor screen info |
| `useWebLocksApi` | Web Locks API for cross-tab coordination |
| `useBroadcastChannel` | Cross-tab/window communication |
| `usePictureInPictureApi` | PiP video control |

```tsx
// Cross-tab communication
const { postMessage, lastMessage } = useBroadcastChannel('app-channel')
postMessage({ type: 'logout' })
```

## Gotchas
- All browser API hooks return safe defaults on SSR (null/false/undefined)
- Advanced APIs (`useIdleDetectionApi`, `useScreenDetailsApi`, `useWebLocksApi`) require explicit browser permission or secure context (HTTPS)

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Create reference docs**

Create the following 11 files using the reference doc template:

**useOnline.md**
- Purpose: Returns `true` when the browser has network connectivity, `false` when offline
- Signature: `function useOnline(): boolean`
- Gotcha: Listens to `online`/`offline` window events. SSR returns `true` (assume online). Does not test actual internet connectivity — only reports browser network status

**useGeolocation.md**
- Purpose: Requests the device's geolocation and returns position/error state
- Signature: `function useGeolocation(options?: PositionOptions): { position: GeolocationPosition | null, error: GeolocationPositionError | null, isLoading: boolean }`
- Gotcha: Triggers a browser permission prompt on first call. HTTPS required. Expensive — do not call on every render

**useNavigatorLanguage.md**
- Purpose: Returns the browser's preferred language (`navigator.language`)
- Signature: `function useNavigatorLanguage(): string | undefined`
- Gotcha: SSR-safe — returns `undefined` on server

**useOrientation.md**
- Purpose: Returns the current screen orientation type and angle, updating on orientation change
- Signature: `function useOrientation(): { type: OrientationType, angle: number } | null`
- When to use: Adjusting layout for portrait vs landscape in PWAs/mobile web

**useVibrate.md**
- Purpose: Triggers the device vibration API with a pattern
- Signature: `function useVibrate(pattern: number | number[], isVibrating: boolean): void`
- Example: `useVibrate([200, 100, 200], shouldVibrate)` — vibrates when `shouldVibrate` is true
- Gotcha: No-ops silently on desktop and iOS (vibration not supported)

**useSpeech.md**
- Purpose: Text-to-speech synthesis using the Web Speech API
- Signature: `function useSpeech(text: string, options?: SpeechSynthesisUtterance options): { isPlaying: boolean, status: string, voiceInfo: object }`
- Gotcha: Requires user interaction to start in some browsers. SSR returns empty state

**useIdleDetectionApi.md**
- Purpose: Detects when the user is idle (no keyboard/mouse activity) using the Idle Detection API with polyfill
- Signature: `function useIdleDetectionApi(options?: { threshold?: number }): { userState: 'active' | 'idle', screenState: 'locked' | 'unlocked' }`
- Gotcha: Requires `'idle-detection'` permission on Chrome. The built-in polyfill activates when the API is unavailable

**useScreenDetailsApi.md**
- Purpose: Provides details about all connected screens (multi-monitor setups)
- Signature: `function useScreenDetailsApi(): { screens: ScreenDetailed[], currentScreen: ScreenDetailed | null }`
- Gotcha: Requires `'window-management'` permission. Single-monitor systems return one entry

**useWebLocksApi.md**
- Purpose: Acquires a Web Lock to coordinate operations across tabs or workers
- Signature: `function useWebLocksApi(lockName: string, callback: (lock: Lock) => Promise<void>): void`
- Gotcha: Lock is held for the duration of the async callback. Requires secure context (HTTPS)

**useBroadcastChannel.md**
- Purpose: Creates a BroadcastChannel for real-time cross-tab/window communication
- Signature: `function useBroadcastChannel(channelName: string): { postMessage: (message: unknown) => void, lastMessage: MessageEvent | null, error: Event | null }`
- Example: `const { postMessage, lastMessage } = useBroadcastChannel('sync'); useEffect(() => { if (lastMessage?.data.type === 'logout') signOut() }, [lastMessage])`
- Gotcha: Does NOT fire in the same tab that sent the message — only other tabs/windows

**usePictureInPictureApi.md**
- Purpose: Manages Picture-in-Picture mode for a video element
- Signature: `function usePictureInPictureApi(ref: RefObject<HTMLVideoElement>): { isInPiP: boolean, request: () => void, exit: () => void }`
- Gotcha: Must be triggered by user gesture. Not supported in all browsers — check `document.pictureInPictureEnabled`

- [ ] **Step 3: Commit**

```bash
git add plugins/rooks/skills/rooks-browser/SKILL.md \
        plugins/rooks/references/hooks/useOnline.md \
        plugins/rooks/references/hooks/useGeolocation.md \
        plugins/rooks/references/hooks/useNavigatorLanguage.md \
        plugins/rooks/references/hooks/useOrientation.md \
        plugins/rooks/references/hooks/useVibrate.md \
        plugins/rooks/references/hooks/useSpeech.md \
        plugins/rooks/references/hooks/useIdleDetectionApi.md \
        plugins/rooks/references/hooks/useScreenDetailsApi.md \
        plugins/rooks/references/hooks/useWebLocksApi.md \
        plugins/rooks/references/hooks/useBroadcastChannel.md \
        plugins/rooks/references/hooks/usePictureInPictureApi.md
git commit -m "feat(rooks): add rooks-browser skill and reference docs"
```

---

## Task 14: rooks-refs Skill + Reference Docs

**Files:**
- Create: `plugins/rooks/skills/rooks-refs/SKILL.md`
- Create: 7 reference docs

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-refs
description: Use when combining multiple refs onto one element, avoiding stale closures in callbacks, bridging callback refs with state, attaching event listeners via ref, or managing ref lifecycle patterns in React.
---

# Rooks — Utilities & Refs

Import: `import { useFreshRef } from 'rooks'` (tree-shakeable)

## Stale Closure Prevention

| Hook | Purpose |
|------|---------|
| `useFreshRef` | Ref that always holds the latest value — safe in closures |
| `useFreshCallback` | Callback that always calls the latest version of a function |
| `useFreshTick` | Like `useFreshRef` but specifically for functions |

```tsx
// Without useFreshRef: stale closure in setInterval
const countRef = useFreshRef(count)
useEffect(() => {
  const id = setInterval(() => {
    console.log(countRef.current) // always latest value
  }, 1000)
  return () => clearInterval(id)
}, []) // empty deps — no stale closure
```

## Combining Refs

| Hook | Purpose |
|------|---------|
| `useForkRef` | Merges two refs (mutable or callback) into one callback ref |
| `useMergeRefs` | Merges any number of refs into one callback ref |

```tsx
// Pass both a forwarded ref and a local ref to the same element
const combinedRef = useForkRef(forwardedRef, localRef)
return <div ref={combinedRef} />
```

## Ref Utilities

| Hook | Purpose |
|------|---------|
| `useRefElement` | Bridges a callback ref to a state variable |
| `useEventListenerRef` | Callback ref that attaches an event listener |

```tsx
// useRefElement — get the DOM element as state for use in effects
const [element, ref] = useRefElement<HTMLDivElement>()
useEffect(() => {
  if (element) initPlugin(element)
}, [element])
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Create useFreshRef.md**

```markdown
# useFreshRef

**Purpose:** Returns a ref that always holds the latest value of a variable — eliminates stale closure bugs in callbacks and intervals.

**Import:** `import { useFreshRef } from 'rooks'`

**Signature:**
```tsx
function useFreshRef<T>(value: T): MutableRefObject<T>
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| value | `T` | The value to keep fresh |

**Returns:** `MutableRefObject<T>` — `.current` always equals the latest `value`

**Example:**
```tsx
import { useFreshRef } from 'rooks'
import { useEffect } from 'react'

function Counter({ onTick }: { onTick: (count: number) => void }) {
  const [count, setCount] = useState(0)
  const countRef = useFreshRef(count)

  useEffect(() => {
    const id = setInterval(() => {
      onTick(countRef.current) // always current count
    }, 1000)
    return () => clearInterval(id)
  }, []) // safe with empty deps

  return <button onClick={() => setCount(c => c + 1)}>{count}</button>
}
```

**When to use:**
- setInterval/setTimeout callbacks that need the latest state without re-creating the timer
- Event listeners that reference component state

**Gotchas:**
- Reading `.current` gives you the value synchronously — no re-render triggered
- This is a ref, not state — changing `.current` does NOT cause a re-render
```

- [ ] **Step 3: Create remaining refs reference docs**

**useFreshCallback.md**
- Purpose: Returns a stable callback function that always invokes the latest version of the provided function
- Signature: `function useFreshCallback<T extends (...args: unknown[]) => unknown>(callback: T): T`
- When to use: Passing a callback to a child component that uses `React.memo` — stable reference, but always calls latest implementation
- Gotcha: The returned function reference is stable (doesn't change between renders) — safe in dependency arrays

**useFreshTick.md**
- Purpose: Like `useFreshRef` but specifically for functions — returns a stable function that always calls the latest version
- Signature: `function useFreshTick<T extends (...args: unknown[]) => unknown>(fn: T): (...args: Parameters<T>) => ReturnType<T>`
- Gotcha: Similar to `useFreshCallback` — choose either based on preference; behavior is equivalent

**useForkRef.md**
- Purpose: Combines exactly two refs (either RefObject or callback refs) into a single callback ref
- Signature: `function useForkRef<T>(refA: Ref<T>, refB: Ref<T>): RefCallback<T>`
- When to use: When implementing a component that accepts a forwarded ref AND needs its own local ref
- Example: `const ref = useForkRef(forwardedRef, internalRef); return <input ref={ref} />`
- Gotcha: Both refs will point to the same element

**useMergeRefs.md**
- Purpose: Merges any number of refs into a single callback ref (generalization of `useForkRef`)
- Signature: `function useMergeRefs<T>(...refs: Array<Ref<T>>): RefCallback<T>`
- Example: `const ref = useMergeRefs(forwardedRef, localRef, measureRef)`
- When to use: When 3+ refs need to point to the same DOM element

**useRefElement.md**
- Purpose: Bridges a callback ref with a state variable — gives you the DOM element as a state value
- Signature: `function useRefElement<T>(): [T | null, RefCallback<T>]`
- Example: `const [el, ref] = useRefElement<HTMLCanvas>(); useEffect(() => { if (el) initCanvas(el) }, [el])`
- When to use: When you need to use the DOM element in a useEffect dependency array (refs don't trigger re-runs)

**useEventListenerRef.md**
- Purpose: Returns a callback ref that automatically attaches an event listener to the element
- Signature: `function useEventListenerRef(eventName: string, handler: EventListener, options?: AddEventListenerOptions): RefCallback<HTMLElement>`
- Example: `const ref = useEventListenerRef('mouseover', handleHover); return <div ref={ref} />`
- Gotcha: Listener is removed automatically when the element unmounts

- [ ] **Step 4: Commit**

```bash
git add plugins/rooks/skills/rooks-refs/SKILL.md \
        plugins/rooks/references/hooks/useFreshRef.md \
        plugins/rooks/references/hooks/useFreshCallback.md \
        plugins/rooks/references/hooks/useFreshTick.md \
        plugins/rooks/references/hooks/useForkRef.md \
        plugins/rooks/references/hooks/useMergeRefs.md \
        plugins/rooks/references/hooks/useRefElement.md \
        plugins/rooks/references/hooks/useEventListenerRef.md
git commit -m "feat(rooks): add rooks-refs skill and reference docs"
```

---

## Task 15: rooks-animation Skill + Reference Docs

**Files:**
- Create: `plugins/rooks/skills/rooks-animation/SKILL.md`
- Create: 5 reference docs

- [ ] **Step 1: Create SKILL.md**

```markdown
---
name: rooks-animation
description: Use when running requestAnimationFrame loops, setting up conditional intervals, scheduling conditional timeouts, locking body scroll during modals/drawers, or observing element resize via ResizeObserver.
---

# Rooks — Animation & Timing

Import: `import { useRaf } from 'rooks'` (tree-shakeable)

## useRaf
Run a callback on every animation frame.

```tsx
useRaf(callback: (timeElapsed: number) => void, isActive: boolean): void

// Usage — animate a value
useRaf((elapsed) => {
  setProgress(Math.min(elapsed / duration, 1))
}, isAnimating)
```

## useIntervalWhen
Run a callback on an interval, but only while a condition is true.

```tsx
useIntervalWhen(callback: () => void, ms: number, when: boolean, startImmediately?: boolean): void

// Usage — poll only while component is visible
const isVisible = useDocumentVisibilityState() === 'visible'
useIntervalWhen(() => refresh(), 5000, isVisible)
```

## useTimeoutWhen
Fire a callback after a delay, but only when a condition is true.

```tsx
useTimeoutWhen(callback: () => void, ms: number, when: boolean): void

// Usage — auto-dismiss after 3s when shown
useTimeoutWhen(() => setVisible(false), 3000, isVisible)
```

## useLockBodyScroll
Lock document body scrolling (for modals, drawers, sheets).

```tsx
useLockBodyScroll(isLocked: boolean): void

// Usage
useLockBodyScroll(isModalOpen)
// Adds overflow:hidden to body while true, restores on false/unmount
```

## useResizeObserverRef
Observe element resize with ResizeObserver — fires callback on size change.

```tsx
const [ref] = useResizeObserverRef((entries: ResizeObserverEntry[]) => {
  const { width, height } = entries[0].contentRect
  setDimensions({ width, height })
})
return <div ref={ref} />
```

## Full API Reference
Each hook: `references/hooks/<hookName>.md`
```

- [ ] **Step 2: Create reference docs**

Create the following 5 files using the reference doc template:

**useRaf.md**
- Purpose: Runs a callback on every `requestAnimationFrame` tick while active
- Signature: `function useRaf(callback: (timeElapsed: number) => void, isActive?: boolean): void`
- Parameters: `callback` receives total elapsed time in ms since first activation; `isActive` (default true) — stops RAF loop when false
- Gotcha: Callback runs at display refresh rate (~60fps). Always guard with `isActive` to stop the loop — an always-running RAF loop is expensive

**useIntervalWhen.md**
- Purpose: Like `setInterval` but only runs while a condition is true, with automatic cleanup
- Signature: `function useIntervalWhen(callback: () => void, ms: number, when: boolean, startImmediately?: boolean): void`
- Parameters: `startImmediately` (default false) — if true, fires callback immediately when `when` becomes true before waiting `ms`
- Gotcha: Resets the interval timer whenever `when` toggles. Use `startImmediately: true` for polling patterns where you want an immediate first fetch

**useTimeoutWhen.md**
- Purpose: Fires a callback once after `ms` milliseconds, but only when `when` is true
- Signature: `function useTimeoutWhen(callback: () => void, ms: number, when: boolean): void`
- When to use: Auto-dismiss toasts, notifications, banners after a delay
- Gotcha: If `when` becomes false before the timeout fires, the timeout is cancelled. If `when` toggles back to true, the timeout restarts

**useLockBodyScroll.md**
- Purpose: Prevents body scroll while `isLocked` is true — for modals, drawers, bottom sheets
- Signature: `function useLockBodyScroll(isLocked: boolean): void`
- Example: `useLockBodyScroll(isModalOpen)` — pass the modal's open state
- Gotcha: Sets `document.body.style.overflow = 'hidden'`. On iOS Safari, this may not fully prevent scroll — use with a `-webkit-overflow-scrolling` workaround for full iOS support

**useResizeObserverRef.md**
- Purpose: Returns a callback ref that fires a callback whenever the element's size changes using ResizeObserver
- Signature: `function useResizeObserverRef(callback: ResizeObserverCallback, options?: ResizeObserverOptions): [RefCallback<HTMLElement>]`
- When to use: Responsive charts, text truncation detection, adaptive layouts
- Gotcha: ResizeObserver fires on mount with the initial size — handle the first call gracefully

- [ ] **Step 3: Commit**

```bash
git add plugins/rooks/skills/rooks-animation/SKILL.md \
        plugins/rooks/references/hooks/useRaf.md \
        plugins/rooks/references/hooks/useIntervalWhen.md \
        plugins/rooks/references/hooks/useTimeoutWhen.md \
        plugins/rooks/references/hooks/useLockBodyScroll.md \
        plugins/rooks/references/hooks/useResizeObserverRef.md
git commit -m "feat(rooks): add rooks-animation skill and reference docs"
```

---

## Task 16: Premium-Web Bridge

**Files:**
- Modify: `plugins/premium-web/skills/premium-web/SKILL.md`

- [ ] **Step 1: Add rooks to step 10**

In `plugins/premium-web/skills/premium-web/SKILL.md`, find step 10:

```
10. When delegating to other plugins, invoke them directly (e.g., `/premium-core research`)
```

Replace with:

```
10. When delegating to other plugins, invoke them directly (e.g., `/premium-core research`)
11. Before writing any React hooks or custom React utility logic, invoke `/rooks` to check if a Rooks hook already solves the problem.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-web/skills/premium-web/SKILL.md
git commit -m "feat(premium-web): invoke rooks before writing custom React hooks"
```

---

## Task 17: Final Validation

- [ ] **Step 1: Verify plugin structure**

```bash
ls plugins/rooks/.claude-plugin/
# Expected: plugin.json

ls plugins/rooks/skills/
# Expected: rooks rooks-animation rooks-browser rooks-dom rooks-effects rooks-events rooks-keyboard rooks-performance rooks-refs rooks-state

ls plugins/rooks/references/hooks/ | wc -l
# Expected: ~80 files
```

- [ ] **Step 2: Verify marketplace registration**

```bash
cat .claude-plugin/marketplace.json | python3 -c "import sys,json; plugins=json.load(sys.stdin)['plugins']; print([p['name'] for p in plugins])"
# Expected: [..., 'rooks']
```

- [ ] **Step 3: Verify all SKILL.md files have valid frontmatter**

```bash
for f in plugins/rooks/skills/*/SKILL.md; do
  echo "=== $f ==="
  head -5 "$f"
done
```

Each should start with `---`, have `name:` and `description:` fields, and `description` should start with "Use when".

- [ ] **Step 4: Final commit**

```bash
git add .
git commit -m "feat(rooks): complete rooks plugin v1.0.0"
```
