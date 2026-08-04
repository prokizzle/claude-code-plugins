---
name: rooks
description: "Use when about to write a custom React hook, or when you do not yet know which Rooks hook fits — this is the router: it identifies the right category and hands off. If you already know the category, invoke that skill directly instead: rooks-state, rooks-browser, rooks-effects, rooks-events, rooks-keyboard, rooks-dom, rooks-refs, rooks-performance, rooks-animation. Check Rooks before writing custom solutions."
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
