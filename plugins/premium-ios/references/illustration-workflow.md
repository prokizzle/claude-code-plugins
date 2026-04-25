# Illustration Workflow

Managing illustration-heavy apps (Headspace, Calm, Duolingo model) where 100+ designer illustrations are core to the experience. Covers organisation, appearance variants, delivery, memory management, and OTA updates.

---

## Asset Organisation

Organise by category/level/scene, not by file type:

```
Illustrations/
├── Onboarding/
│   ├── welcome-scene.imageset/
│   ├── feature-highlight-1.imageset/
│   └── feature-highlight-2.imageset/
├── Meditation/
│   ├── Beginner/
│   │   ├── breathing-exercise.imageset/
│   │   └── body-scan.imageset/
│   ├── Intermediate/
│   │   └── focused-attention.imageset/
│   └── Advanced/
│       └── open-awareness.imageset/
├── Rewards/
│   ├── streak-3-day.imageset/
│   ├── streak-7-day.imageset/
│   └── streak-30-day.imageset/
└── Seasonal/
    ├── spring-header.imageset/
    └── winter-header.imageset/
```

### Naming Convention

`{category}-{scene}-{variant}` — e.g., `meditation-breathing-light`, `rewards-streak7-dark`.

Keep names lowercase with hyphens. Avoid generic names like `image1` or `bg`.

---

## Appearance Mode Variants

### Strategy Selection

| Approach | When | Effort |
|---|---|---|
| **Tinted** | Illustrations use flat colours from design tokens | Low — one asset, tinted at runtime |
| **Separate light/dark** | Illustrations have complex shading, texture, or mood differences | High — two asset variants per illustration |
| **Adaptive overlay** | Photographic base with colour overlay that shifts | Medium — one asset, overlay view modifier |

### Tinted Approach

```swift
Image("meditation-breathing")
    .renderingMode(.template)
    .foregroundStyle(Color.accentColor)
```

Works only for single-colour or duo-tone illustrations.

### Separate Variants

Use the asset catalog Appearances setting (Any, Dark). The correct variant loads automatically:

```swift
Image("meditation-breathing")  // resolves light or dark automatically
```

### Adaptive Overlay

```swift
Image("meditation-breathing")
    .overlay {
        Color(.systemBackground)
            .opacity(colorScheme == .dark ? 0.15 : 0)
            .blendMode(.overlay)
    }
```

Useful when dark mode needs a subtle tone shift rather than a completely different illustration.

---

## Delivery Strategy Decision Tree

```
Total illustration count?

  <50 illustrations, <30 MB total
    → Bundle in asset catalog
    → Group into sprite atlases by scene

  50–200 illustrations
    → On-Demand Resources
    → Tag by category (e.g., "meditation-beginner", "rewards")
    → Prefetch next likely category
    → Initial install: onboarding + first session only

  200+ illustrations, or illustrations update without app release
    → CDN-hosted with manifest
    → Cache aggressively (illustrations rarely change once published)
    → Background Assets for seasonal/themed updates
    → Placeholder illustrations in bundle as fallback
```

See `references/asset-pipeline.md` for implementation details of each delivery mechanism.

---

## Memory Management

Illustration-heavy apps are the most common source of memory warnings. Manage carefully.

### UIImage vs CGImage Lifecycle

```swift
// UIImage holds a reference to CGImage — releasing UIImage releases the bitmap
// BUT: UIImage created from asset catalog may be cached by the system

// Force-load and control lifecycle:
actor IllustrationCache {
    private var cache = NSCache<NSString, UIImage>()

    init(countLimit: Int = 30, totalCostLimit: Int = 100 * 1024 * 1024) {
        cache.countLimit = countLimit
        cache.totalCostLimit = totalCostLimit  // 100 MB
    }

    func image(named name: String) -> UIImage? {
        if let cached = cache.object(forKey: name as NSString) {
            return cached
        }
        guard let image = UIImage(named: name) else { return nil }
        let cost = Int(image.size.width * image.size.height * image.scale * image.scale * 4)
        cache.setObject(image, forKey: name as NSString, cost: cost)
        return image
    }

    func purge() {
        cache.removeAllObjects()
    }
}
```

### Low-Memory Handling

```swift
NotificationCenter.default.addObserver(
    forName: UIApplication.didReceiveMemoryWarningNotification,
    object: nil,
    queue: .main
) { _ in
    Task { await illustrationCache.purge() }
}
```

### Image Cache Sizing Guidelines

| Device RAM | Suggested Cache Limit | Max Concurrent Full-Screen Images |
|---|---|---|
| 3 GB (iPhone SE 3) | 60 MB | 3-4 |
| 4 GB (iPhone 15) | 100 MB | 6-8 |
| 6 GB (iPhone 15 Pro) | 150 MB | 10-12 |
| 8 GB (iPhone 16 Pro) | 200 MB | 15+ |

Use `ProcessInfo.processInfo.physicalMemory` to select the appropriate tier at launch.

---

## Parallax Layering

Multiple illustration layers offset based on scroll position for depth:

```swift
struct ParallaxHeader: View {
    let scrollOffset: CGFloat

    var body: some View {
        ZStack {
            Image("scene-background")
                .resizable()
                .aspectRatio(contentMode: .fill)
                .offset(y: scrollOffset * 0.3)    // slowest layer

            Image("scene-midground")
                .resizable()
                .aspectRatio(contentMode: .fill)
                .offset(y: scrollOffset * 0.5)    // medium layer

            Image("scene-foreground")
                .resizable()
                .aspectRatio(contentMode: .fill)
                .offset(y: scrollOffset * 0.8)    // fastest layer
        }
        .clipped()
    }
}
```

### Extracting Scroll Offset

```swift
ScrollView {
    content
        .background(
            GeometryReader { geometry in
                Color.clear.preference(
                    key: ScrollOffsetPreferenceKey.self,
                    value: geometry.frame(in: .named("scroll")).minY
                )
            }
        )
}
.coordinateSpace(name: "scroll")
.onPreferenceChange(ScrollOffsetPreferenceKey.self) { offset = $0 }
```

Keep parallax subtle — 2-3 layers maximum. Respect `accessibilityReduceMotion` by disabling offset when true.

---

## OTA Update Workflow

Push new illustrations without an app release:

### Manifest Model

```swift
struct IllustrationManifest: Codable {
    let version: Int
    let illustrations: [IllustrationEntry]
}

struct IllustrationEntry: Codable {
    let id: String
    let url: URL
    let category: String
    let checksum: String
    let lightVariant: URL?
    let darkVariant: URL?
}
```

### Update Flow

1. App launch → fetch manifest from CDN
2. Compare `version` with stored version
3. If newer: download changed illustrations in background
4. Store in app's caches directory (not documents — system can purge)
5. `IllustrationCache` checks caches directory first, asset catalog as fallback

### Fallback Chain

```
1. Caches directory (CDN-downloaded, latest)
2. Asset catalog (bundled at build time, guaranteed available)
3. Placeholder (solid colour or low-res thumbnail)
```

Never show a broken image. Always have a fallback at each level.

---

## Integration with Premium-iOS Create Flow

1. **Step 6 (Icons + Illustrations):** Use `bedrock-image` MCP to generate initial illustration set. Organise output using the folder structure above.
2. **Step 4 (Animations):** For animated illustrations, pair static assets with Rive state machines (see `references/rive-integration.md`).
3. **Asset Pipeline:** Route illustrations through the delivery strategy decision tree in `references/asset-pipeline.md`.
4. **Seasonal Updates:** Use Background Assets framework to pre-position seasonal illustrations. Tag ODR groups by season.
