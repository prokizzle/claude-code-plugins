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
