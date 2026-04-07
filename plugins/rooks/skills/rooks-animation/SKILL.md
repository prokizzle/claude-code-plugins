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
