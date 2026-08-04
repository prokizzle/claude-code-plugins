---
name: rooks-browser
description: "Use when accessing browser APIs: geolocation, online/offline status, speech synthesis, device vibration, device orientation, navigator language, idle detection, screen details, web locks, broadcast channel, or picture-in-picture."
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
