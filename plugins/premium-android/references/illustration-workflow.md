# Illustration Workflow

Managing illustration-heavy apps (Headspace, Calm, Duolingo model) where 100+ designer illustrations are core to the experience. Covers resource organisation, night mode variants, delivery, memory management, and OTA updates.

---

## Drawable Resource Organisation

Organise by feature/category/scene, not by file type. Android resource names must be lowercase snake_case (`[a-z0-9_]` only):

```
res/
├── drawable/                         ← vector drawables and light raster
│   ├── onboarding_welcome_scene.xml
│   ├── onboarding_feature_1.webp
│   ├── meditation_breathing.xml
│   ├── meditation_body_scan.xml
│   ├── rewards_streak_3day.webp
│   ├── rewards_streak_7day.webp
│   └── seasonal_spring_header.webp
└── drawable-night/                   ← dark mode overrides only
    ├── onboarding_welcome_scene.xml  ← only if meaningfully different
    └── seasonal_spring_header.webp
```

For large illustration sets, use **Play Asset Delivery packs** with the same naming convention inside `assets/`:

```
assetpack-meditation/src/main/assets/
├── meditation/
│   ├── beginner/
│   │   ├── breathing.webp
│   │   └── body_scan.webp
│   ├── intermediate/
│   │   └── focused_attention.webp
│   └── advanced/
│       └── open_awareness.webp
```

### Naming Convention

`{feature}_{scene}_{variant}` — e.g., `meditation_breathing_light`, `rewards_streak7_dark`.

Keep names lowercase with underscores. Avoid generic names like `image1` or `bg`.

---

## Night Mode Variants

### Strategy Selection

| Approach | When | Effort |
|---|---|---|
| **Tinted** | Illustrations use flat colours from Material 3 tokens | Low — one VectorDrawable, tinted via `tint` |
| **Separate light/dark** | Complex shading, texture, or mood differences | High — two asset variants per illustration |
| **Adaptive overlay** | Photographic base with subtle tone shift for dark | Medium — one asset, composable overlay |

### Tinted Approach (VectorDrawable)

```kotlin
Image(
    painter = painterResource(R.drawable.meditation_breathing),
    contentDescription = null,
    colorFilter = ColorFilter.tint(MaterialTheme.colorScheme.primary)
)
```

Works only for single-colour or duo-tone vector illustrations.

### Separate Variants

Place the dark variant in `drawable-night/` with the same filename. Load with standard `painterResource()` — the system resolves automatically:

```kotlin
Image(
    painter = painterResource(R.drawable.meditation_breathing),
    contentDescription = null
)
```

### Adaptive Overlay

```kotlin
val isDark = isSystemInDarkTheme()

Box {
    Image(
        painter = painterResource(R.drawable.meditation_breathing),
        contentDescription = null,
        modifier = Modifier.fillMaxSize()
    )
    if (isDark) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.radialGradient(
                        colors = listOf(Color.Transparent, Color.Black.copy(alpha = 0.15f))
                    )
                )
        )
    }
}
```

---

## Asset Delivery Decision Tree

```
Total illustration count?

  <50 illustrations, <30 MB total
    → Bundle in res/drawable
    → Night variants in drawable-night/

  50–150 illustrations
    → Play Asset Delivery: fast-follow packs per category
    → Pack per feature (meditation, rewards, onboarding)
    → Initial install: onboarding + first session only

  150+ illustrations, or illustrations update without app release
    → CDN-hosted with Coil
    → Aggressive disk cache (illustrations rarely change once published)
    → WorkManager for background prefetch
    → Bundled placeholder illustrations as fallback
```

See `references/asset-pipeline.md` for implementation details of each delivery mechanism.

---

## Memory Management with Coil

Illustration-heavy apps are the most common source of OOM errors on mid-range devices. Manage carefully.

### Cache Configuration by Device RAM

```kotlin
fun buildImageLoader(context: Context): ImageLoader {
    val availableMemoryMb = Runtime.getRuntime().maxMemory() / (1024 * 1024)
    val memoryCacheSizeMb = when {
        availableMemoryMb >= 512 -> 150   // flagship devices
        availableMemoryMb >= 256 -> 100   // mid-range
        else -> 60                         // low-end
    }

    return ImageLoader.Builder(context)
        .memoryCache {
            MemoryCache.Builder(context)
                .maxSizeBytes(memoryCacheSizeMb * 1024 * 1024)
                .build()
        }
        .diskCache {
            DiskCache.Builder()
                .directory(context.cacheDir.resolve("illustrations"))
                .maxSizeBytes(300L * 1024 * 1024)  // 300 MB disk
                .build()
        }
        .bitmapPool(BitmapPool(50L * 1024 * 1024))  // 50 MB bitmap pool
        .build()
}
```

### Cache Sizing Guidelines

| Device RAM | Memory Cache | Max Concurrent Full-Screen Images |
|---|---|---|
| 2 GB (low-end) | 60 MB | 3-4 |
| 4 GB (mid-range) | 100 MB | 6-8 |
| 6 GB (flagship) | 150 MB | 10-12 |
| 8 GB (premium) | 200 MB | 15+ |

### Low-Memory Handling

```kotlin
// In Application class
override fun onTrimMemory(level: Int) {
    super.onTrimMemory(level)
    if (level >= ComponentCallbacks2.TRIM_MEMORY_MODERATE) {
        // Coil's singleton clears memory cache automatically
        // Force clear if needed:
        imageLoader.memoryCache?.clear()
    }
}
```

Coil automatically trims its memory cache in response to `onTrimMemory` when using the singleton. No extra wiring needed for the default case.

---

## Background Prefetch with WorkManager

Pre-load the next likely illustration category before the user navigates to it:

```kotlin
class IllustrationPrefetchWorker(
    context: Context,
    params: WorkerParameters
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val category = inputData.getString(KEY_CATEGORY) ?: return Result.failure()
        val urls = fetchManifestUrls(category)

        urls.forEach { url ->
            applicationContext.imageLoader.execute(
                ImageRequest.Builder(applicationContext)
                    .data(url)
                    .memoryCachePolicy(CachePolicy.DISABLED)  // disk cache only
                    .diskCachePolicy(CachePolicy.ENABLED)
                    .build()
            )
        }

        return Result.success()
    }

    companion object {
        const val KEY_CATEGORY = "category"

        fun enqueue(context: Context, category: String) {
            val request = OneTimeWorkRequestBuilder<IllustrationPrefetchWorker>()
                .setInputData(workDataOf(KEY_CATEGORY to category))
                .setConstraints(
                    Constraints.Builder()
                        .setRequiredNetworkType(NetworkType.UNMETERED)
                        .build()
                )
                .build()

            WorkManager.getInstance(context)
                .enqueueUniqueWork(
                    "prefetch_$category",
                    ExistingWorkPolicy.KEEP,
                    request
                )
        }
    }
}
```

Enqueue prefetch when the user enters a category screen, preparing the next depth level for instant display.

---

## OTA Update Workflow

Push new illustrations without an app release using a manifest + Coil disk cache:

### Manifest Model

```kotlin
@Serializable
data class IllustrationManifest(
    val version: Int,
    val illustrations: List<IllustrationEntry>
)

@Serializable
data class IllustrationEntry(
    val id: String,
    val url: String,
    val category: String,
    val checksum: String,
    val nightUrl: String? = null
)
```

### Update Flow

1. App launch → fetch manifest from CDN
2. Compare `version` with stored version in `DataStore`
3. If newer: enqueue `IllustrationPrefetchWorker` per changed category
4. Coil stores downloaded images in disk cache (system manages eviction)
5. At display time: Coil serves from disk cache; bundled placeholder as final fallback

### Fallback Chain

```
1. Coil disk cache (CDN-downloaded, latest version)
2. res/drawable bundled asset (build-time version, always available)
3. Placeholder (solid colour or low-res thumbnail)
```

Never show a broken image. Always have a placeholder at each level. Use Coil's `placeholder` and `error` parameters on every `AsyncImage`.

---

## Parallax Layering

Multiple illustration layers offset based on scroll position for depth:

```kotlin
@Composable
fun ParallaxHeader(scrollOffset: Float) {
    Box(modifier = Modifier.fillMaxWidth().height(300.dp).clipToBounds()) {
        Image(
            painter = painterResource(R.drawable.scene_background),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer { translationY = scrollOffset * 0.3f }  // slowest
        )
        Image(
            painter = painterResource(R.drawable.scene_midground),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer { translationY = scrollOffset * 0.5f }  // medium
        )
        Image(
            painter = painterResource(R.drawable.scene_foreground),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer { translationY = scrollOffset * 0.8f }  // fastest
        )
    }
}
```

Extract scroll offset via `NestedScrollConnection` or `ScrollState`:

```kotlin
val scrollState = rememberScrollState()
val parallaxOffset = scrollState.value.toFloat()
```

Keep parallax subtle — 2-3 layers maximum. Check `LocalReducedMotion` and disable offset when true.

---

## Integration with Premium-Android Create Flow

1. **Step 6 (Icons + Illustrations):** Organise generated illustrations using the directory structure above. Use `bedrock-image` MCP for initial illustration generation.
2. **Step 4 (Animations):** For animated illustrations, pair static assets with Rive state machines (see `references/rive-integration.md`).
3. **Asset Pipeline:** Route illustrations through the delivery strategy decision tree in `references/asset-pipeline.md`.
4. **Seasonal Updates:** Use WorkManager + CDN manifest to pre-position seasonal illustrations. Prefetch on Wi-Fi before the season starts.
