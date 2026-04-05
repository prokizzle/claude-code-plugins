# Asset Pipeline

End-to-end workflow for designer assets: export from Figma, organise in Xcode, optimise delivery. The goal is zero manual file shuffling — a repeatable pipeline from design tool to device.

---

## Figma Export Strategy

### Format Selection

| Asset Type | Format | Why |
|---|---|---|
| **Icons** (tab bar, feature) | SVG | Scales perfectly, small size, colorable at runtime |
| **Illustrations** (vector) | PDF | Asset catalog renders @1x/2x/3x automatically |
| **Illustrations** (raster/textured) | PNG @1x, @2x, @3x | Pixel-perfect at each density |
| **Photos / hero images** | HEIF or WebP | Best compression for photographic content |
| **App icon** | PNG 1024x1024 | Required by App Store; Xcode generates all sizes |

### Export Checklist

1. **Flatten effects.** Export with shadows/blurs baked in — do not rely on runtime effects for designer intent.
2. **Name convention:** `feature-name_asset-name` (e.g., `onboarding_hero-illustration`, `settings_profile-icon`).
3. **Color space:** sRGB for standard, Display P3 for wide-gamut photography.
4. **Slice correctly:** Export with no extra padding unless the design specifies touch target padding.

---

## Asset Catalog Organisation

### Folder Hierarchy

Organise by feature, not by file type:

```
Assets.xcassets/
├── AppIcon.appiconset/
├── Colors/
│   ├── Brand/
│   └── Semantic/
├── Onboarding/
│   ├── onboarding-hero.imageset/
│   ├── onboarding-step1.imageset/
│   └── onboarding-step2.imageset/
├── Dashboard/
│   ├── dashboard-chart-bg.imageset/
│   └── dashboard-empty-state.imageset/
├── Settings/
│   └── settings-profile-placeholder.imageset/
├── TabBar/
│   ├── tab-home.imageset/
│   ├── tab-explore.imageset/
│   └── tab-profile.imageset/
└── Shared/
    ├── logo.imageset/
    └── placeholder.imageset/
```

### Appearance Variants

For assets that differ between light and dark mode:

1. In the asset catalog, select the image set
2. In Attributes Inspector, set Appearances → "Any, Dark"
3. Drop the light variant in "Any Appearance" slot
4. Drop the dark variant in "Dark Appearance" slot

SwiftUI resolves the correct variant automatically via `Image("asset-name")`.

---

## Atlas Grouping

Xcode automatically creates texture atlases from sprite atlas folders in the asset catalog.

### Setup

1. Create a `SpriteAtlas` folder in the asset catalog (e.g., `OnboardingAtlas.spriteatlas`)
2. Drag related images into the atlas folder
3. Xcode packs them into a single texture at build time

### Benefits

- **~80% size reduction** for related sprites (shared colour table, efficient packing)
- **Fewer draw calls** when rendering multiple sprites from the same atlas
- Automatic for SpriteKit; manual `UIImage(named:in:)` for UIKit/SwiftUI

### When to Atlas

- Groups of related icons rendered on the same screen
- Sprite sheets for SpriteKit scenes
- Illustration sets for onboarding (loaded together)

Do not atlas unrelated images or images loaded on different screens — it wastes memory.

---

## On-Demand Resources (ODR)

For apps with 50-500 assets that users may not all need immediately.

### Concept

Tag assets with resource tags. iOS downloads them on demand and purges them when storage is low.

### Setup

1. In Xcode target → Resource Tags, create tag groups by feature:
   - `level-1`, `level-2`, `level-3` (game levels)
   - `onboarding`, `premium-content`, `seasonal-themes`
2. Assign tags to asset catalog image sets or data files
3. Mark as "Initial Install Tags", "Prefetch Tags", or "Download On Demand"

### Request API

```swift
actor ODRManager {
    private var activeRequests: [String: NSBundleResourceRequest] = [:]

    func prefetch(tag: String) async throws {
        let request = NSBundleResourceRequest(tags: [tag])
        request.loadingPriority = NSBundleResourceRequestLoadingPriorityUrgent
        activeRequests[tag] = request

        try await request.beginAccessingResources()
        // Resources are now available — use Image("asset-name") as normal
    }

    func release(tag: String) {
        activeRequests[tag]?.endAccessingResources()
        activeRequests[tag] = nil
    }

    func progress(for tag: String) -> Progress? {
        activeRequests[tag]?.progress
    }
}
```

### Best Practices

- Prefetch the next likely tag (e.g., next onboarding step, next game level)
- Show a progress indicator for large tag groups (>10 MB)
- Release tags when the user leaves the feature
- Test ODR with "On Demand Resources" Xcode scheme setting enabled

---

## Background Assets (iOS 16.4+)

For apps that need to proactively push new content without user interaction.

### BADownloadManager

```swift
import BackgroundAssets

final class AssetDownloadDelegate: NSObject, BADownloaderExtension {
    func downloads(for request: BAContentRequest,
                   manifestURL: URL,
                   extensionInfo: BAAppExtensionInfo) -> Set<BADownload> {
        let download = BAURLDownload(
            identifier: "seasonal-theme-spring",
            request: URLRequest(url: themeURL),
            applicationGroupIdentifier: "group.com.app.shared"
        )
        return [download]
    }

    func download(_ download: BADownload,
                  finishedWithFileURL fileURL: URL) {
        // Move file to shared container
    }
}
```

### When to Use

- Seasonal content updates (themes, illustrations)
- Large asset packs the app needs before the user opens it
- Pre-positioning content based on user preferences

---

## CDN-Hosted Assets

For apps with 500+ assets or assets that update independently of app releases.

### URLSession Caching

```swift
actor RemoteAssetLoader {
    private let session: URLSession

    init() {
        let config = URLSessionConfiguration.default
        config.urlCache = URLCache(
            memoryCapacity: 50 * 1024 * 1024,   // 50 MB memory
            diskCapacity: 200 * 1024 * 1024       // 200 MB disk
        )
        config.requestCachePolicy = .returnCacheDataElseLoad
        self.session = URLSession(configuration: config)
    }

    func loadImage(from url: URL) async throws -> UIImage {
        let (data, response) = try await session.data(from: url)

        guard let httpResponse = response as? HTTPURLResponse,
              (200...299).contains(httpResponse.statusCode) else {
            throw AssetLoadError.httpError
        }

        guard let image = UIImage(data: data) else {
            throw AssetLoadError.invalidImageData
        }
        return image
    }
}
```

### Cache Headers

Configure the CDN to return:
- `Cache-Control: max-age=86400` (24h for frequently changing assets)
- `Cache-Control: max-age=31536000, immutable` (1y for versioned assets)
- `ETag` for conditional requests
- `Last-Modified` for revalidation

### CDN Organisation

```
cdn.example.com/
├── v1/
│   ├── illustrations/
│   │   ├── onboarding-hero.webp
│   │   └── onboarding-hero@2x.webp
│   ├── themes/
│   │   └── spring-2025/
│   └── manifest.json           ← lists all assets + versions
```

Use a manifest file to check for updates at app launch.

---

## Decision Tree

```
How many designer assets?

  <50 assets
    → Bundle in asset catalog
    → Atlas related groups for size savings

  50–500 assets
    → On-Demand Resources
    → Tag by feature/level
    → Prefetch next likely tag

  500+ assets, or assets update without app release
    → CDN-hosted
    → URLSession + URLCache
    → Manifest-driven updates
    → Background Assets for proactive download

  Seasonal/themed content that changes quarterly
    → Background Assets framework
    → Push new assets before user opens app
```
