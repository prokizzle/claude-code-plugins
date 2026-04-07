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
