# Asset Pipeline

End-to-end workflow for designer assets: export from Figma, organise in Android Studio, optimise delivery. The goal is zero manual file shuffling — a repeatable pipeline from design tool to device.

---

## Figma Export Strategy

### Format Selection

| Asset Type | Format | Why |
|---|---|---|
| **Icons** (nav bar, feature) | SVG → VectorDrawable XML | Scales perfectly, no density variants, colorable at runtime |
| **Illustrations** (vector) | SVG → VectorDrawable XML | Single file for all densities, no rasterisation |
| **Illustrations** (raster/textured) | WebP @1x, @2x, @3x (mdpi/xhdpi/xxxhdpi) | Best compression for complex artwork |
| **Photos / hero images** | WebP | ~30% smaller than PNG, supported from API 17+ |
| **App icon** | PNG 1024×1024 (adaptive layers) | Android Studio generates all density variants |

### Export Checklist

1. **Flatten effects.** Export with shadows/blurs baked in for raster assets — SVG shadows via `<filter>` may not import cleanly.
2. **Name convention:** `feature_asset_name` (snake_case, lowercase) — e.g., `onboarding_hero_illustration`, `settings_profile_icon`. Android resources only allow `[a-z0-9_]`.
3. **Color space:** sRGB for standard assets; Display P3 assets are not yet supported in VectorDrawable.
4. **No extra padding:** Export at exact art bounds unless the design specifies touch target padding.

---

## SVG → VectorDrawable Import

Android Studio converts SVG files to VectorDrawable XML at import time.

### Import Steps

1. Right-click `res/drawable` in Android Studio → **New → Vector Asset**
2. Choose **Local file (SVG, PSD)**
3. Select the exported SVG from Figma
4. Review the preview — complex gradients or filters may need manual cleanup
5. Click **Finish** — Studio generates `drawable/icon_name.xml`

### VectorDrawable Limitations

- No raster filters (blur, drop shadow as raster effect)
- No complex SVG filters or `<feMorphology>`
- Gradient support: linear and radial only (no sweep in older APIs)
- Maximum recommended path complexity: ~200 path commands before rendering slows

For illustrations exceeding these limits, export as WebP instead.

---

## Density Variants

For raster assets that cannot be expressed as vectors:

```
res/
├── drawable-mdpi/        ← 1× baseline (160 dpi)
│   └── onboarding_hero.webp
├── drawable-hdpi/        ← 1.5×
│   └── onboarding_hero.webp
├── drawable-xhdpi/       ← 2×
│   └── onboarding_hero.webp
├── drawable-xxhdpi/      ← 3×
│   └── onboarding_hero.webp
└── drawable-xxxhdpi/     ← 4× (launcher icons only, usually)
    └── onboarding_hero.webp
```

In practice: provide mdpi, xhdpi, and xxhdpi. Android scales between densities automatically. Only add xxxhdpi for launcher icons.

**Prefer vector drawables** wherever possible — a single `drawable/icon.xml` file eliminates all density variants.

---

## Night Mode Variants

For assets that differ between light and dark mode:

```
res/
├── drawable/
│   └── illustration_breathing.webp        ← light (default)
└── drawable-night/
    └── illustration_breathing.webp        ← dark variant
```

Load with standard `painterResource(R.drawable.illustration_breathing)` — the system resolves the correct variant automatically.

---

## App Bundles with Density Splits

By default, Android App Bundles only deliver the density resources matching the device. No extra configuration needed — the Play Store strips unused densities at install time.

```kotlin
// app/build.gradle.kts
android {
    bundle {
        density { enableSplit = true }   // default: true
        language { enableSplit = true }
        abi { enableSplit = true }
    }
}
```

This reduces install size by ~40% for apps with many raster density variants.

---

## Play Asset Delivery

For apps with 50+ MB of assets that users may not all need immediately.

### Asset Pack Types

| Type | Delivered | Best For |
|---|---|---|
| **install-time** | With app install | Core assets always needed |
| **fast-follow** | Shortly after install in background | Assets needed in first session |
| **on-demand** | When requested at runtime | Optional features, seasonal content |

### Setup

1. Create an asset pack module in your project:

```
assetpack-onboarding/
├── build.gradle.kts
└── src/
    └── main/
        ├── assets/
        │   └── onboarding/
        │       └── hero.webp
        └── AndroidManifest.xml
```

2. Configure `build.gradle.kts` for the asset pack:

```kotlin
plugins {
    id("com.android.asset-pack")
}

assetPack {
    packName = "onboarding_assets"
    dynamicDelivery {
        deliveryType = "fast-follow"
    }
}
```

3. Include in the app module:

```kotlin
// app/build.gradle.kts
android {
    assetPacks += [":assetpack-onboarding"]
}
```

### Runtime Access (on-demand packs)

```kotlin
val assetPackManager = AssetPackManagerFactory.getInstance(context)

val request = AssetPackLocationRequest.newBuilder()
    .addPackName("seasonal_content")
    .build()

assetPackManager.requestProgressUpdates(request, executor) { state ->
    when (state.status()) {
        AssetPackStatus.DOWNLOADING -> showProgress(state.bytesDownloaded(), state.totalBytesToDownload())
        AssetPackStatus.COMPLETED -> loadAssetsFromPack()
        AssetPackStatus.FAILED -> showError(state.errorCode())
        else -> Unit
    }
}
```

---

## Coil for Network-Hosted Images

For apps with 500+ assets or assets that update independently of app releases.

### Gradle Dependency

```kotlin
dependencies {
    implementation("io.coil-kt:coil-compose:2.6.0")
    implementation("io.coil-kt:coil-svg:2.6.0")  // optional: SVG support
}
```

### Basic Usage in Compose

```kotlin
AsyncImage(
    model = ImageRequest.Builder(LocalContext.current)
        .data("https://cdn.example.com/illustrations/hero.webp")
        .crossfade(true)
        .memoryCachePolicy(CachePolicy.ENABLED)
        .diskCachePolicy(CachePolicy.ENABLED)
        .build(),
    contentDescription = "Hero illustration",
    placeholder = painterResource(R.drawable.placeholder),
    error = painterResource(R.drawable.placeholder),
    contentScale = ContentScale.Crop,
    modifier = Modifier.fillMaxWidth()
)
```

### Custom Cache Configuration

```kotlin
val imageLoader = ImageLoader.Builder(context)
    .memoryCache {
        MemoryCache.Builder(context)
            .maxSizePercent(0.20)  // 20% of available memory
            .build()
    }
    .diskCache {
        DiskCache.Builder()
            .directory(context.cacheDir.resolve("image_cache"))
            .maxSizeBytes(200L * 1024 * 1024)  // 200 MB
            .build()
    }
    .respectCacheHeaders(true)  // honour Cache-Control, ETag
    .build()
```

Set as the singleton at application startup via `setSingletonImageLoaderFactory`.

### Cache Headers

Configure the CDN to return:
- `Cache-Control: max-age=86400` (24h for frequently changing assets)
- `Cache-Control: max-age=31536000, immutable` (1y for versioned assets)
- `ETag` for conditional requests

---

## Decision Tree

```
How many designer assets?

  <50 assets
    → Bundle in res/drawable (VectorDrawable or WebP)
    → Night mode variants in drawable-night/

  50–500 assets
    → Play Asset Delivery (fast-follow or on-demand packs)
    → Tag by feature/level
    → Prefetch next likely pack

  500+ assets, or assets update without app release
    → CDN-hosted with Coil
    → DiskCache + MemoryCache
    → Manifest-driven updates
    → WorkManager for background prefetch

  Seasonal/themed content that changes quarterly
    → CDN-hosted + Play Asset Delivery on-demand
    → WorkManager prefetch before season starts
```
