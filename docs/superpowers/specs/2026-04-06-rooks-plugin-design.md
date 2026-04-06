# rooks Plugin Design

**Date:** 2026-04-06
**Status:** Approved
**Scope:** New plugin — `plugins/rooks/`

---

## Overview

`rooks` is a standalone Claude Code plugin that provides comprehensive skills for the [Rooks](https://github.com/imbhargav5/rooks) React hooks library. Its primary purpose is **interception**: before Claude writes custom React hook logic, the orchestrator checks whether Rooks already solves the problem. This prevents redundant custom implementations of patterns Rooks has already solved (debounce, localStorage, window size, keyboard events, etc.).

Premium-web invokes the `rooks` orchestrator during its implement phase as a sub-skill.

---

## Architecture

### Approach: Aggressive Orchestrator + Category Skills + Per-Hook References

- **Orchestrator** (`skills/rooks/SKILL.md`) — fires before any custom React hook writing, maps problem → category skill, handles setup
- **9 category skills** — cover ~80 hooks organized by Rooks' official categories
- **Per-hook reference docs** (`references/hooks/<hookName>.md`) — ~80 files with full API details, parameters, return values, usage examples

---

## Plugin Structure

```
plugins/rooks/
├── .claude-plugin/
│   └── plugin.json
├── skills/
│   ├── rooks/                  # orchestrator
│   │   └── SKILL.md
│   ├── rooks-state/            # 18 hooks
│   │   └── SKILL.md
│   ├── rooks-effects/          # 9 hooks
│   │   └── SKILL.md
│   ├── rooks-events/           # 14 hooks
│   │   └── SKILL.md
│   ├── rooks-keyboard/         # 5 hooks
│   │   └── SKILL.md
│   ├── rooks-performance/      # 4 hooks
│   │   └── SKILL.md
│   ├── rooks-dom/              # ~10 hooks
│   │   └── SKILL.md
│   ├── rooks-browser/          # 11 hooks
│   │   └── SKILL.md
│   ├── rooks-refs/             # 7 hooks
│   │   └── SKILL.md
│   └── rooks-animation/        # 5 hooks
│       └── SKILL.md
└── references/
    └── hooks/                  # ~80 files, one per hook
        ├── useDebounce.md
        ├── useLocalstorageState.md
        └── ...
```

---

## Orchestrator Design

### Trigger Description

> Use when: about to write a custom React hook, reaching for `useEffect` for side effects, managing localStorage/sessionStorage, debouncing or throttling, tracking window size or scroll position, handling keyboard events, managing complex state (arrays, maps, queues), or any common React utility pattern. Check Rooks before writing custom solutions.

### Orchestrator Flow

1. **Intercept** — identify what the user is trying to build
2. **Map to category** — route to the right category skill (and specific reference doc if the hook match is clear)
3. **Setup check** — if `rooks` is absent from `package.json`, offer to add it first
4. **Fallback** — if no Rooks hook fits, say so explicitly and proceed with custom implementation

### Problem-to-Hook Routing Table

| Problem pattern | Category skill | Key hooks |
|----------------|---------------|-----------|
| Debounce, throttle, performance | `rooks-performance` | `useDebounce`, `useDebounceFn`, `useDebouncedValue`, `useThrottle` |
| localStorage, sessionStorage, state persistence | `rooks-state` | `useLocalstorageState`, `useSessionstorageState` |
| Window size, scroll position, media query | `rooks-dom` | `useWindowSize`, `useWindowScrollPosition`, `useMediaMatch` |
| Keyboard shortcuts, key combos, key events | `rooks-keyboard` | `useKey`, `useKeyBindings`, `useKeys` |
| Click outside, hover, long press, drag-drop | `rooks-events` | `useOutsideClickRef`, `useOnHoverRef`, `useOnLongPress`, `useIsDroppingFiles` |
| Async useEffect, mount/unmount lifecycle | `rooks-effects` | `useAsyncEffect`, `useDidMount`, `useWillUnmount`, `useDeepCompareEffect` |
| Array/map/queue/counter state | `rooks-state` | `useArrayState`, `useMapState`, `useQueueState`, `useCounter` |
| Stale closure, fresh ref, ref utilities | `rooks-refs` | `useFreshRef`, `useFreshCallback`, `useForkRef`, `useMergeRefs` |
| Viewport detection, intersection observer | `rooks-dom` | `useInViewRef`, `useIntersectionObserverRef` |
| requestAnimationFrame, interval, timeout | `rooks-animation` | `useRaf`, `useIntervalWhen`, `useTimeoutWhen` |
| Toggle, undo state, previous value | `rooks-state` | `useToggle`, `useUndoState`, `usePreviousDifferent` |
| Geolocation, online status, browser APIs | `rooks-browser` | `useGeolocation`, `useOnline`, `useSpeech`, `useVibrate` |
| Element dimensions, resize tracking | `rooks-dom` | `useDimensionsRef`, `useResizeObserverRef` |
| Focus management | `rooks-events` | `useFocus`, `useFocusWithin` |

---

## Category Skills

Each category skill:
- Lists all hooks in the category with one-line descriptions
- Shows the most common usage patterns inline (5–10 lines each)
- Links to `references/hooks/<hookName>.md` for full API details
- Includes a "when NOT to use Rooks" note where relevant

### Categories & Hook Counts

| Skill | Hooks | Coverage |
|-------|-------|---------|
| `rooks-state` | 18 | Array, counter, map, storage, select, queue, undo, toggle, safe setState |
| `rooks-events` | 14 | Click outside, hover, long press, focus, drag-drop, window scroll/resize |
| `rooks-browser` | 11 | Geolocation, online, speech, vibrate, orientation, idle detection, broadcast |
| `rooks-effects` | 9 | Async effect, deep compare, mount/unmount, document title, lifecycle logger |
| `rooks-dom` | ~10 | Window size, scroll position, media match, in-view, dimensions, mouse, fullscreen |
| `rooks-refs` | 7 | Fresh ref, fresh callback, fork ref, merge refs, event listener ref |
| `rooks-animation` | 5 | RAF, interval, timeout, lock body scroll, resize observer |
| `rooks-keyboard` | 5 | Key, key bindings, key ref, keys combo, input |
| `rooks-performance` | 4 | Debounce, debounced value, debounce fn, throttle |

---

## Per-Hook Reference Docs

Each `references/hooks/<hookName>.md` contains:
- **Purpose** — one sentence
- **Import** — `import { useDebounce } from 'rooks'`
- **Signature** — TypeScript function signature
- **Parameters** — table with name, type, description
- **Returns** — what it returns
- **Example** — minimal working example (10–15 lines)
- **When to use** — 2–3 bullet points
- **Gotchas** — common mistakes or SSR considerations

---

## Premium-Web Bridge

In `premium-web`'s orchestrator skill (`skills/premium-web/SKILL.md`), add to the **implement** phase:

> Before writing React hooks or utility logic, invoke the `rooks` skill to check if a Rooks hook already solves the problem.

Single-line addition — no structural change to premium-web.

---

## `plugin.json`

```json
{
  "name": "rooks",
  "description": "Comprehensive skills for the Rooks React hooks library — orchestrator checks Rooks before writing custom hooks",
  "version": "1.0.0",
  "keywords": ["react", "hooks", "rooks", "debounce", "state", "events", "performance"]
}
```

---

## Marketplace Registration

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

---

## Out of Scope (v1)

- Automatic migration of existing custom hooks to Rooks equivalents
- Rooks version compatibility matrix
- React Native compatibility notes per hook
