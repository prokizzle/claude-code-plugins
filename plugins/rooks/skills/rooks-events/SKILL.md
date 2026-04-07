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
