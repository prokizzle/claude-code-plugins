# OmniLottie / Lambda.ai Integration Reference

AI-generated Lottie animations via Lambda.ai's OmniLottie API. Supplements the native Canvas animation system with higher-quality, illustrated animations for key moments. iOS 17+.

---

## 1. Authentication

### API Key Setup

The `OMNILOTTIE_API_KEY` is read from `~/.envrc` (direnv convention):

```bash
# ~/.envrc
export OMNILOTTIE_API_KEY="sk-lam-..."
```

**Build-time**: The skill reads the env var directly when calling the Lambda.ai API during the `create` phase. No additional configuration needed — direnv loads it into the shell environment.

**Runtime (on-demand)**: The app reads the key from the process environment, injected via Tuist config:

```swift
// Tuist/ProjectDescriptionHelpers/Environment.swift
import ProjectDescription

extension Configuration {
    static var debug: Configuration {
        .debug(
            name: "Debug",
            settings: [
                "OMNILOTTIE_API_KEY": .string(Environment.omniLottieApiKey.getString(default: ""))
            ]
        )
    }

    static var release: Configuration {
        .release(
            name: "Release",
            settings: [
                // Key injected via CI secrets — do not hardcode
                "OMNILOTTIE_API_KEY": .string(Environment.omniLottieApiKey.getString(default: ""))
            ]
        )
    }
}
```

```swift
// Sources/Core/Config/AppConfig.swift
enum AppConfig {
    static var omniLottieAPIKey: String {
        // Reads from Info.plist where Tuist writes OMNILOTTIE_API_KEY
        Bundle.main.infoDictionary?["OMNILOTTIE_API_KEY"] as? String ?? ""
    }

    static var hasOmniLottie: Bool { !omniLottieAPIKey.isEmpty }
}
```

> **Security**: Never commit the key. Add `OMNILOTTIE_API_KEY` to `.gitignore` patterns and CI secret vaults. The app gracefully falls back to native Canvas when the key is absent.

---

## 2. Build-Time Pipeline

During the `create` phase, AI-generated animations are pre-built and bundled as static assets.

### Pipeline Steps

1. **Thinking-graph determines needed animations** — The `create` skill queries the thinking-graph for the strategy decision node (`visual-strategy-decision`) and screen inventory. It identifies which screens need non-trivial animation: onboarding, empty states, celebration moments, and ambient backgrounds.

2. **Generate prompts** — Using the strategy-specific templates from Section 3, construct prompts per animation slot.

3. **Call Lambda.ai OmniLottie API**:

```bash
curl -X POST https://cloud.lambda.ai/api/v1/omnilottie/generate \
  -H "Authorization: Bearer $OMNILOTTIE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "...",
    "duration": 3.0,
    "loop": true,
    "background": "transparent"
  }'
```

4. **Save Lottie JSON** to `Resources/Animations/<name>.lottie`

5. **Register via Tuist** — Files are auto-discovered via `resources: ["Resources/**"]` in `Project.swift`:

```swift
// Tuist/Project.swift (target definition excerpt)
.target(
    name: "App",
    destinations: .iOS,
    product: .app,
    bundleId: "com.example.app",
    sources: ["Sources/**"],
    resources: ["Resources/**"],   // picks up Resources/Animations/*.lottie
    dependencies: [
        .external(name: "Lottie"),
        // ...
    ]
)
```

6. **Generate `LottieManifest.swift`** — After all animations are downloaded, emit this file:

```swift
// Sources/Core/Animations/LottieManifest.swift
// AUTO-GENERATED during `create` phase — do not edit manually.
// Re-run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode) to regenerate after adding new animations.

import Foundation

/// Maps semantic animation slots to bundled Lottie file names.
/// All files live in Resources/Animations/ and are included via Tuist resources glob.
enum LottieManifest: String, CaseIterable {

    // MARK: - Onboarding
    case onboardingIntro        = "onboarding_intro"
    case onboardingFeature1     = "onboarding_feature_1"
    case onboardingFeature2     = "onboarding_feature_2"
    case onboardingFeature3     = "onboarding_feature_3"
    case onboardingComplete     = "onboarding_complete"

    // MARK: - Empty States
    case emptyHome              = "empty_home"
    case emptySearch            = "empty_search"
    case emptyFavorites         = "empty_favorites"
    case emptyNotifications     = "empty_notifications"

    // MARK: - Celebration
    case celebrationSuccess     = "celebration_success"
    case celebrationMilestone   = "celebration_milestone"
    case celebrationStreak      = "celebration_streak"

    // MARK: - Ambient Backgrounds
    case ambientHome            = "ambient_home"
    case ambientProfile         = "ambient_profile"
    case ambientPaywall         = "ambient_paywall"

    // MARK: - Loading
    case loadingGeneric         = "loading_generic"

    // MARK: - Helpers

    /// File name with .lottie extension for use with LottieAnimationView
    var fileName: String { "\(rawValue).lottie" }

    /// Whether this animation was successfully bundled at build time
    var isBundled: Bool {
        Bundle.main.url(forResource: rawValue, withExtension: "lottie") != nil
    }
}
```

---

## 3. Prompt Templates Per Strategy

### Universal Rules (apply to ALL prompts)

- `no text, no words, no letters`
- Use exact hex colors from `ColorTokens` — never generic color names
- `transparent background` unless the animation is a full-screen ambient fill
- Specify exact duration (seconds) and loop behavior
- Include style modifier matching the strategy: `flat editorial illustration` / `soft depth spatial` / `dramatic cinematic`
- End every prompt with the app's theme palette reference: `palette: [#HEX1, #HEX2, #HEX3]`

---

### Editorial Strategy

Personality: magazine-quality illustrated scenes, high detail, full-bleed energy, vibrant but structured.

| Slot | Prompt Template |
|---|---|
| **Onboarding** | `flat editorial illustration, [scene description matching product], bold shapes, layered depth, soft motion, no text no words no letters, transparent background, 4s loop, palette: [#006FFD, #FF9500, #FFFFFF, #1C1C1E]` |
| **Empty state** | `flat editorial illustration, minimalist [content-type] objects floating gently, whimsical, inviting, soft bounce loop, no text no words no letters, transparent background, 3s loop, palette: [#006FFD, #F2F2F7, #8E8E93]` |
| **Celebration** | `flat editorial illustration, confetti explosion with illustrated ribbons and stars, energetic burst then settle, joyful, no text no words no letters, transparent background, 2.5s play-once, palette: [#FF9500, #006FFD, #34C759, #FFFFFF]` |
| **Ambient background** | `editorial full-bleed abstract gradient landscape, subtle slow drift, painterly editorial texture, full-screen fill, 8s seamless loop, no text no words no letters, palette: [#006FFD, #5856D6, #F2F2F7]` |

---

### Spatial Strategy

Personality: soft depth, glass-like translucency, organized geometry, calm and purposeful.

| Slot | Prompt Template |
|---|---|
| **Onboarding** | `soft depth spatial illustration, [scene description], frosted glass layers, gentle 3D float, depth-of-field blur on background elements, no text no words no letters, transparent background, 4s loop, palette: [#007AFF, #5E5CE6, #FFFFFF, #F2F2F7]` |
| **Empty state** | `spatial soft illustration, [content-type] icon emerging from mist, depth layers, glass surface reflections, inviting idle animation, no text no words no letters, transparent background, 3s loop, palette: [#007AFF, #D1D1D6, #FFFFFF]` |
| **Celebration** | `spatial depth celebration, glowing orbs rising and scattering, soft light trails, volumetric feel, no text no words no letters, transparent background, 2.5s play-once, palette: [#0A84FF, #5E5CE6, #30D158, #FFFFFF]` |
| **Ambient background** | `spatial frosted glass abstract, slow flowing translucent layers with subtle depth shift, full-screen fill, 10s seamless loop, no text no words no letters, palette: [#0A84FF, #5E5CE6, #000000]` |

---

### Cinematic Strategy

Personality: dramatic, moody, hero-moment focus, minimal elements with maximum emotional weight.

| Slot | Prompt Template |
|---|---|
| **Onboarding** | `dramatic cinematic illustration, [scene description], high contrast chiaroscuro lighting, slow cinematic pan, single hero element, no text no words no letters, transparent background, 5s loop, palette: [#FF453A, #0A84FF, #FFFFFF, #000000]` |
| **Empty state** | `cinematic minimal illustration, lone [content-type] object in vast empty space, dramatic single light source, slow gentle rotation, melancholic but hopeful mood, no text no words no letters, transparent background, 4s loop, palette: [#48484A, #FFFFFF, #0A84FF]` |
| **Celebration** | `cinematic hero moment, dramatic light burst expanding outward, film-grain texture overlay, slow-motion particle drift after burst, no text no words no letters, transparent background, 3s play-once, palette: [#FFD60A, #FFFFFF, #000000]` |
| **Ambient background** | `cinematic full-screen abstract, slow dramatic light sweep across dark gradient, volumetric rays, full-screen fill, 12s seamless loop, no text no words no letters, palette: [#000000, #1C1C1E, #0A84FF]` |

---

## 4. On-Demand Runtime Pipeline

For animations that must be personalized per-user or per-context (e.g., per-card contextual backgrounds), generate at runtime.

### LottieService Actor

```swift
// Sources/Core/Animations/LottieService.swift
import Foundation

actor LottieService {
    static let shared = LottieService()

    private let cache = DiskCache(name: "lottie-runtime")
    private let apiEndpoint = URL(string: "https://cloud.lambda.ai/api/v1/omnilottie/generate")!
    private var inFlight: [String: Task<Data, Error>] = [:]

    private init() {}

    // MARK: - Public API

    /// Returns Lottie JSON data for `prompt`, using disk cache when available.
    /// Throws `LottieServiceError.noAPIKey` when key is absent — callers should fall back to native Canvas.
    func animation(for prompt: String, theme: String) async throws -> Data {
        guard AppConfig.hasOmniLottie else {
            throw LottieServiceError.noAPIKey
        }

        let key = cacheKey(prompt: prompt, theme: theme)

        if let cached = cache.load(key: key) {
            return cached
        }

        // Deduplicate concurrent requests for the same key
        if let existing = inFlight[key] {
            return try await existing.value
        }

        let task = Task<Data, Error> {
            let data = try await generateAnimation(prompt: prompt)
            cache.save(key: key, data: data)
            return data
        }
        inFlight[key] = task

        defer { inFlight[key] = nil }
        return try await task.value
    }

    /// Prefetch animations during idle time (e.g., after onboarding completes).
    /// Silently ignores failures — prefetch is best-effort.
    func prefetch(prompts: [(prompt: String, theme: String)]) {
        Task.detached(priority: .background) { [weak self] in
            guard let self else { return }
            for item in prompts {
                _ = try? await self.animation(for: item.prompt, theme: item.theme)
            }
        }
    }

    // MARK: - Private

    private func generateAnimation(prompt: String) async throws -> Data {
        var request = URLRequest(url: apiEndpoint)
        request.httpMethod = "POST"
        request.setValue("Bearer \(AppConfig.omniLottieAPIKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 30

        let body: [String: Any] = [
            "prompt": prompt,
            "duration": 3.0,
            "loop": true,
            "background": "transparent"
        ]
        request.httpBody = try JSONSerialization.data(withJSONObject: body)

        let (data, response) = try await URLSession.shared.data(for: request)

        guard let http = response as? HTTPURLResponse else {
            throw LottieServiceError.invalidResponse
        }

        switch http.statusCode {
        case 200...299:
            return data
        case 401:
            throw LottieServiceError.unauthorized
        case 429:
            throw LottieServiceError.rateLimited
        case 500...599:
            throw LottieServiceError.serverError(statusCode: http.statusCode)
        default:
            throw LottieServiceError.httpError(statusCode: http.statusCode)
        }
    }

    private func cacheKey(prompt: String, theme: String) -> String {
        let raw = "\(prompt)|\(theme)"
        return Data(raw.utf8).base64EncodedString()
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "=", with: "")
    }
}

// MARK: - Errors

enum LottieServiceError: LocalizedError {
    case noAPIKey
    case unauthorized
    case rateLimited
    case invalidResponse
    case serverError(statusCode: Int)
    case httpError(statusCode: Int)

    var errorDescription: String? {
        switch self {
        case .noAPIKey:         return "OmniLottie API key not configured — using native fallback"
        case .unauthorized:     return "OmniLottie API key invalid or expired"
        case .rateLimited:      return "OmniLottie rate limit exceeded — using native fallback"
        case .invalidResponse:  return "Unexpected response from OmniLottie API"
        case .serverError(let code): return "OmniLottie server error \(code)"
        case .httpError(let code):   return "OmniLottie HTTP error \(code)"
        }
    }
}
```

### DiskCache Helper

```swift
// Sources/Core/Animations/DiskCache.swift
import Foundation

struct DiskCache {
    let directory: URL

    // MARK: - Init

    init(name: String) {
        let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        directory = caches.appendingPathComponent(name, isDirectory: true)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    }

    // MARK: - API

    func load(key: String) -> Data? {
        let url = fileURL(for: key)
        return try? Data(contentsOf: url)
    }

    func save(key: String, data: Data) {
        let url = fileURL(for: key)
        try? data.write(to: url, options: .atomic)
    }

    func exists(key: String) -> Bool {
        FileManager.default.fileExists(atPath: fileURL(for: key).path)
    }

    // MARK: - Private

    private func fileURL(for key: String) -> URL {
        directory.appendingPathComponent(key)
    }
}
```

---

## 5. Fallback Chain

When OmniLottie is unavailable (no API key, offline, rate limited), fall through this chain. **Never leave blank space.**

```
1. Check LottieManifest — use bundled build-time animation if isBundled == true
       ↓ (not bundled)
2. Native Canvas fallback by animation category:
   • Ambient        → WaveAnimation or FloatingParticles
   • Loading        → PulseAnimation or LoadingDots
   • Celebration    → ConfettiEffect
   • Empty state    → FloatingParticles
       ↓ (category unknown)
3. PulseAnimation with brand primary color — always renders
```

### AnimationView with Fallback

```swift
// Sources/UI/Components/AdaptiveAnimationView.swift
import SwiftUI
import Lottie

/// Renders an OmniLottie animation when available, falling back to native Canvas.
struct AdaptiveAnimationView: View {
    let slot: LottieManifest
    let category: AnimationCategory
    @Environment(\.colorTokens) private var tokens

    @State private var lottieData: Data?
    @State private var useFallback = false

    var body: some View {
        Group {
            if let data = lottieData, !useFallback {
                LottieAnimationView(data: data)
            } else {
                nativeFallback
            }
        }
        .task {
            if slot.isBundled {
                lottieData = loadBundled()
            } else {
                useFallback = true
            }
        }
    }

    @ViewBuilder
    private var nativeFallback: some View {
        switch category {
        case .ambient:     WaveAnimation(color: tokens.primary)
        case .loading:     PulseAnimation(color: tokens.primary)
        case .celebration: ConfettiEffect()
        case .empty:       FloatingParticles(color: tokens.foregroundSecondary)
        }
    }

    private func loadBundled() -> Data? {
        guard let url = Bundle.main.url(forResource: slot.rawValue, withExtension: "lottie") else {
            return nil
        }
        return try? Data(contentsOf: url)
    }
}

enum AnimationCategory {
    case ambient
    case loading
    case celebration
    case empty
}
```

---

## 6. What Uses OmniLottie vs Native Canvas

| Use Case | Source | Tier | Reasoning |
|---|---|---|---|
| Onboarding illustrated scenes | OmniLottie | Build-time | Shown once, high impression value — worth bundling |
| Celebration / success moments | OmniLottie | Build-time | High-emotion moment justifies quality investment |
| Empty state illustrations | OmniLottie | Build-time | Repeated view — quality matters, static asset is fine |
| Ambient looping backgrounds | OmniLottie | Build-time or on-demand | Build-time for global; on-demand for per-screen personalization |
| Per-card contextual backgrounds | OmniLottie | On-demand | Context-specific, can't be pre-bundled |
| Button spray / glow / shake / bounce | Native Canvas | — | Must be instant, zero latency, no network dependency |
| Loading indicators (pulse, dots, skeleton) | Native Canvas | — | Must work offline, appear before any network call |
| Progress rings / gauge fills | Native Canvas | — | Data-driven, must update in real time |
| Confetti burst | Either | — | Native Canvas is fine; OmniLottie if brand needs illustrated style |
| Haptic feedback companion animation | Native Canvas | — | Frame-perfect sync with UIFeedbackGenerator requires local rendering |

---

## 7. SPM Dependency via Tuist

### Package Declaration

```swift
// Tuist/Package.swift
// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "App",
    dependencies: [
        .package(url: "https://github.com/airbnb/lottie-ios", from: "4.5.0"),
        // ... other packages
    ]
)
```

### Target Dependency

```swift
// Tuist/Project.swift
.target(
    name: "App",
    // ...
    dependencies: [
        .external(name: "Lottie"),
    ]
)
```

### SwiftUI Usage

```swift
import SwiftUI
import Lottie

struct LottieAnimationView: View {
    let data: Data

    var body: some View {
        LottieView(animation: .from(data: data))
            .playing(loopMode: .loop)
            .animationSpeed(1.0)
    }
}

// Play-once variant for celebrations
struct LottiePlayOnceView: View {
    let data: Data
    var onComplete: (() -> Void)? = nil

    var body: some View {
        LottieView(animation: .from(data: data))
            .playing(loopMode: .playOnce)
            .animationDidFinish { _ in onComplete?() }
    }
}
```

### Loading from LottieManifest (build-time)

```swift
extension LottieView {
    /// Convenience init from a bundled LottieManifest case.
    init?(manifest: LottieManifest) {
        guard let url = Bundle.main.url(
            forResource: manifest.rawValue,
            withExtension: "lottie"
        ), let data = try? Data(contentsOf: url) else {
            return nil
        }
        self.init(animation: .from(data: data))
    }
}
```
