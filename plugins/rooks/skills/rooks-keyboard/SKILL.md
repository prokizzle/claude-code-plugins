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
