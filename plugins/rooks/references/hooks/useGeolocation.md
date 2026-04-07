# useGeolocation

**Purpose:** Requests the device's geolocation and returns position/error state.

**Import:** `import { useGeolocation } from 'rooks'`

**Signature:**
```tsx
function useGeolocation(
  options?: PositionOptions
): {
  position: GeolocationPosition | null
  error: GeolocationPositionError | null
  isLoading: boolean
}
```

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| options | `PositionOptions` (optional) | enableHighAccuracy, timeout, maximumAge |

**Returns:** `{ position, error, isLoading }`

**Example:**
```tsx
import { useGeolocation } from 'rooks'

function LocationDisplay() {
  const { position, error, isLoading } = useGeolocation({ enableHighAccuracy: true })

  if (isLoading) return <span>Getting location...</span>
  if (error) return <span>Error: {error.message}</span>
  return (
    <div>
      Lat: {position?.coords.latitude}, Lng: {position?.coords.longitude}
    </div>
  )
}
```

**When to use:**
- Location-aware features, mapping, distance calculations

**Gotchas:**
- Triggers a browser permission prompt on first call. HTTPS required. Expensive — do not call on every render
