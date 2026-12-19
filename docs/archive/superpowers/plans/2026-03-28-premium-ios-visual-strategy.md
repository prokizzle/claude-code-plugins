# Premium iOS Visual Strategy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace generic SwiftUI patterns in the premium-ios plugin with a strategy-aware design system where thinking-graph reasons about visual identity per-app, and OmniLottie generates polished animations via Lambda.ai.

**Architecture:** All changes are to markdown reference docs inside `plugins/premium-ios/`. No Swift compilation — these are skill instructions that Claude follows when building apps. Two new reference files define the visual strategy system and OmniLottie integration. Five existing files get rewritten to remove generic patterns and inject strategy-aware alternatives.

**Tech Stack:** Markdown reference docs, Swift code examples (for skill output), Lambda.ai OmniLottie API, lottie-ios SPM package

**Spec:** `docs/superpowers/specs/2026-03-28-premium-ios-visual-strategy-design.md`

---

## File Map

### New files

| File | Responsibility |
|---|---|
| `references/visual-strategies.md` | Defines all three strategies (editorial, spatial, cinematic). Per-strategy specs for nav, search, collections, settings, dashboards, empty states, tabs. Thinking-graph decision criteria. StrategyTokens Swift code. |
| `references/omnilottie.md` | Lambda.ai OmniLottie API: auth, prompt engineering per strategy, build-time pipeline, runtime LottieService actor, disk caching, native Canvas fallback. |

### Rewritten files

| File | What changes |
|---|---|
| `references/premium-design-system.md` | Add VisualStrategy enum, StrategyTokens, thinking-graph integration, OmniLottie in animation section. Remove any text implying generic patterns are the default. |
| `references/native-components.md` | Replace PremiumStatCard, PremiumListRow, PremiumEmptyState, SettingsRow, PremiumSectionHeader with strategy-aware components: HeroHeader, FloatingCard, ParallaxScrollContainer, ChromelessNavContainer, PremiumSearchOverlay, BrandedSettingsCard, StrategyEmptyState, StrategyDashboardCard. Keep PremiumCard, PremiumTextField, PremiumBadge, PremiumAvatar, PremiumSkeleton, ToastManager, PremiumProgressBar (they are strategy-agnostic). |
| `references/native-ui-kit.md` | Replace all Screen Patterns (Settings, Dashboard, List) with strategy-aware screen patterns. Replace ButtonStyles section header to note these are strategy-agnostic. Replace Navigation Components section. Keep Accessibility Utilities, Feedback Components. |
| `references/create.md` | New Step 2: strategy selection via thinking-graph. Updated Step 3: OmniLottie generation pipeline. Updated Step 5: icons section adds OmniLottie. Updated Step 7: navigation uses strategy system. |
| `references/bedrock-assets.md` | Add OmniLottie section alongside Nova Canvas. Prompt templates per strategy. Build-time vs on-demand workflow. |

### Modified files (minor edits)

| File | What changes |
|---|---|
| `references/native-theme-engine.md` | Add `strategy` property to ThemeManager |
| `references/init.md` | Add lottie-ios to SPM deps |
| `references/tuist-config.md` | Add lottie-ios to dependencies array |
| `skills/premium-ios/SKILL.md` | Update `create` description |

---

## Task 1: Create visual-strategies.md

**Files:**
- Create: `plugins/premium-ios/references/visual-strategies.md`

- [ ] **Step 1: Write the strategy definitions and StrategyTokens**

```markdown
# Visual Strategy System

Three visual strategies selected by thinking-graph per-app. Every component, screen pattern, and navigation chrome reads the active strategy.

## Strategy Selection (Thinking-Graph)

During the `create` flow, thinking-graph reads product-marketing-context and selects a strategy:

**Inputs:**
- App category (from product-marketing-context)
- Target audience and use patterns
- Content type (media-heavy, data-heavy, task-oriented)
- Competitive landscape

**Decision node format:**
"Visual strategy: [strategy] — [reasoning based on category, audience, content type]"

**Selection criteria:**

| Signal | Editorial | Spatial | Cinematic |
|---|---|---|---|
| Content type | Media, articles, social posts, podcasts | Metrics, wellness data, ambient info | Tasks, notes, events, creative output |
| User behavior | Browse, consume, discover | Monitor, reflect, check-in | Create, organize, complete |
| Screen density | Few items, large, rich | Medium density, layered | High density, compact, functional |
| Imagery | Hero images are core content | Background ambiance, not focal | Minimal, accent only |
| Example apps | Apple Music, Spotify, Instagram | Weather, Health, Headspace | Things 3, Bear, Fantastical |

The strategy is stored in the design system and persisted to the Obsidian vault at `<project>/Decisions/`.

## VisualStrategy Enum

```swift
enum VisualStrategy: String, Codable, CaseIterable {
    case editorial
    case spatial
    case cinematic
}
```

## StrategyTokens

```swift
enum HeaderStyle { case parallaxHero, floatingGlass, minimalPill }
enum CardStyle { case fullBleed, floating, elevated }
enum NavChromeStyle { case hidden, glassOverlay, minimalBar }
enum TransitionStyle { case crossfade, depthPush, morphing }
enum SearchStyle { case heroCollapse, glassOverlay, slideDown }
enum TabStyle { case standard, floatingPill, minimalDots, drawer, pageSwipe }
enum CollectionStyle { case magazine, floatingDepth, staggeredReveal }

struct StrategyTokens {
    let strategy: VisualStrategy

    var headerStyle: HeaderStyle {
        switch strategy {
        case .editorial: .parallaxHero
        case .spatial: .floatingGlass
        case .cinematic: .minimalPill
        }
    }

    var cardStyle: CardStyle {
        switch strategy {
        case .editorial: .fullBleed
        case .spatial: .floating
        case .cinematic: .elevated
        }
    }

    var navChrome: NavChromeStyle {
        switch strategy {
        case .editorial: .hidden
        case .spatial: .glassOverlay
        case .cinematic: .minimalBar
        }
    }

    var transitionStyle: TransitionStyle {
        switch strategy {
        case .editorial: .crossfade
        case .spatial: .depthPush
        case .cinematic: .morphing
        }
    }

    var searchStyle: SearchStyle {
        switch strategy {
        case .editorial: .heroCollapse
        case .spatial: .glassOverlay
        case .cinematic: .slideDown
        }
    }

    var tabStyle: TabStyle {
        // Default per strategy — thinking-graph can override
        switch strategy {
        case .editorial: .pageSwipe
        case .spatial: .floatingPill
        case .cinematic: .standard
        }
    }

    var collectionStyle: CollectionStyle {
        switch strategy {
        case .editorial: .magazine
        case .spatial: .floatingDepth
        case .cinematic: .staggeredReveal
        }
    }
}
```

## Environment Injection

```swift
private struct StrategyTokensKey: EnvironmentKey {
    static let defaultValue = StrategyTokens(strategy: .cinematic)
}

extension EnvironmentValues {
    var strategyTokens: StrategyTokens {
        get { self[StrategyTokensKey.self] }
        set { self[StrategyTokensKey.self] = newValue }
    }
}
```

Injected alongside existing `.colors` in ThemeProvider.
```

- [ ] **Step 2: Write per-strategy pattern specs for navigation**

Append to the file — the navigation section covering all three strategies with Swift code examples for ChromelessNavContainer, parallax headers, glass overlays, and minimal pill headers.

```markdown
## Pattern: Navigation

No view should call `.navigationTitle()` or `.toolbar {}` directly unless thinking-graph explicitly decides the native pattern fits this screen.

### ChromelessNavContainer

Wraps every screen. Reads strategy from environment.

```swift
struct ChromelessNavContainer<Content: View>: View {
    let title: String
    var heroImage: Image? = nil
    var onBack: (() -> Void)? = nil
    @ViewBuilder let content: () -> Content

    @Environment(\.strategyTokens) private var tokens
    @Environment(\.colors) private var colors

    var body: some View {
        switch tokens.headerStyle {
        case .parallaxHero:
            EditorialNavLayout(title: title, heroImage: heroImage, onBack: onBack, content: content)
        case .floatingGlass:
            SpatialNavLayout(title: title, onBack: onBack, content: content)
        case .minimalPill:
            CinematicNavLayout(title: title, onBack: onBack, content: content)
        }
    }
}
```

### Editorial: Parallax hero header

Title rendered inline over a full-bleed hero image. Fades as user scrolls. No system navigation bar.

```swift
struct EditorialNavLayout<Content: View>: View {
    let title: String
    var heroImage: Image?
    var onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @Environment(\.colors) private var colors
    @State private var scrollOffset: CGFloat = 0

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                // Hero
                ZStack(alignment: .bottomLeading) {
                    if let heroImage {
                        heroImage
                            .resizable()
                            .scaledToFill()
                            .frame(height: 320 + max(-scrollOffset, 0)) // parallax stretch
                            .clipped()
                            .offset(y: scrollOffset > 0 ? -scrollOffset * 0.5 : 0) // parallax scroll
                    } else {
                        Rectangle()
                            .fill(colors.primary.gradient)
                            .frame(height: 320)
                    }

                    // Gradient overlay for text legibility
                    LinearGradient(colors: [.clear, colors.background.opacity(0.8)],
                                   startPoint: .top, endPoint: .bottom)
                        .frame(height: 120)
                        .frame(maxHeight: .infinity, alignment: .bottom)

                    // Title
                    Text(title)
                        .typography(TypographyTokens.displayMedium)
                        .foregroundStyle(.white)
                        .padding(.horizontal, Spacing.lg)
                        .padding(.bottom, Spacing.xl)
                        .opacity(max(0, 1 - scrollOffset / 200))
                }
                .frame(height: 320)

                // Content below hero
                content()
            }
            .background(GeometryReader { geo in
                Color.clear.preference(key: ScrollOffsetKey.self,
                    value: -geo.frame(in: .named("scroll")).origin.y)
            })
        }
        .coordinateSpace(name: "scroll")
        .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }
        .ignoresSafeArea(edges: .top)
        .overlay(alignment: .topLeading) {
            if let onBack {
                Button(action: onBack) {
                    Image(systemName: "chevron.left")
                        .font(.title3.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(Spacing.md)
                        .background(.ultraThinMaterial, in: Circle())
                }
                .padding(.top, 54) // safe area
                .padding(.leading, Spacing.md)
            }
        }
    }
}
```

### Spatial: Floating glass title bar

Glass-blurred title bar that gains opacity as user scrolls. Content floats underneath.

```swift
struct SpatialNavLayout<Content: View>: View {
    let title: String
    var onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @Environment(\.colors) private var colors
    @State private var scrollOffset: CGFloat = 0

    var body: some View {
        ZStack(alignment: .top) {
            ScrollView {
                content()
                    .padding(.top, 80) // space for floating header
                    .background(GeometryReader { geo in
                        Color.clear.preference(key: ScrollOffsetKey.self,
                            value: -geo.frame(in: .named("scroll")).origin.y)
                    })
            }
            .coordinateSpace(name: "scroll")
            .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }

            // Floating glass header
            HStack {
                if let onBack {
                    Button(action: onBack) {
                        Image(systemName: "chevron.left")
                            .font(.body.weight(.semibold))
                            .foregroundStyle(colors.foreground)
                    }
                }
                Text(title)
                    .typography(TypographyTokens.headingH3)
                    .foregroundStyle(colors.foreground)
                Spacer()
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.vertical, Spacing.md)
            .background(.ultraThinMaterial.opacity(min(1, scrollOffset / 100)))
            .clipShape(RoundedRectangle(cornerRadius: scrollOffset > 50 ? 0 : CornerRadius.xl))
            .padding(.horizontal, scrollOffset > 50 ? 0 : Spacing.md)
            .padding(.top, scrollOffset > 50 ? 0 : Spacing.sm)
            .animation(AnimationTokens.fast, value: scrollOffset > 50)
        }
    }
}
```

### Cinematic: Minimal morphing title

Small title that scales and repositions on scroll. Minimal back arrow with custom animation.

```swift
struct CinematicNavLayout<Content: View>: View {
    let title: String
    var onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @Environment(\.colors) private var colors
    @State private var scrollOffset: CGFloat = 0

    private var titleScale: CGFloat {
        let progress = min(1, scrollOffset / 100)
        return 1.0 - progress * 0.3 // scales from 1.0 to 0.7
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                // Large title area
                HStack {
                    if let onBack {
                        Button(action: onBack) {
                            Image(systemName: "arrow.left")
                                .font(.body)
                                .foregroundStyle(colors.foregroundSecondary)
                        }
                        .transition(.opacity)
                    }
                    Text(title)
                        .typography(TypographyTokens.headingH1)
                        .foregroundStyle(colors.foreground)
                        .scaleEffect(titleScale, anchor: .leading)
                    Spacer()
                }
                .padding(.horizontal, Spacing.lg)
                .padding(.top, Spacing.xl)
                .padding(.bottom, Spacing.lg)

                content()
            }
            .background(GeometryReader { geo in
                Color.clear.preference(key: ScrollOffsetKey.self,
                    value: -geo.frame(in: .named("scroll")).origin.y)
            })
        }
        .coordinateSpace(name: "scroll")
        .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }
    }
}

// Shared scroll offset preference key
struct ScrollOffsetKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = nextValue() }
}
```

### When native navigation is acceptable

Thinking-graph may decide native `NavigationStack` + `.navigationTitle` fits when:
- The screen is a deep utility (e.g. a form buried 3 levels deep)
- Users expect standard iOS behavior (e.g. system Settings-like preferences)
- The screen has no visual identity — it's purely functional

Record the decision: `"Navigation: native — [reasoning]"`
```

- [ ] **Step 3: Write per-strategy pattern specs for search, collections, settings, dashboards, empty states, and tabs**

Append sections to the file covering all remaining patterns. Each section follows the same structure: one subsection per strategy with Swift code, plus a "when native is acceptable" note with thinking-graph decision criteria.

Cover:
- **Search**: Editorial hero-collapse, Spatial glass overlay, Cinematic slide-down. `PremiumSearchOverlay` component.
- **Collections**: Editorial magazine layout, Spatial floating depth cards with `rotation3DEffect`, Cinematic staggered reveal. All use `matchedGeometryEffect` for detail transitions.
- **Settings**: `BrandedSettingsCard` component. Profile hero, preference cards (not list rows), live theme preview.
- **Dashboards**: `StrategyDashboardCard`. Editorial full-bleed metric, Spatial translucent bubble, Cinematic animated counter.
- **Empty states**: `StrategyEmptyState`. Always uses OmniLottie animation or Nova Canvas illustration, never bare SF Symbol.
- **Tabs**: All three options (standard with tint, floating pill, page swipe/drawer). Thinking-graph decision criteria for when standard tab bar is fine.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-ios/references/visual-strategies.md
git commit -m "feat(premium-ios): add visual-strategies.md — editorial, spatial, cinematic"
```

---

## Task 2: Create omnilottie.md

**Files:**
- Create: `plugins/premium-ios/references/omnilottie.md`

- [ ] **Step 1: Write the OmniLottie API integration reference**

```markdown
# OmniLottie Integration (Lambda.ai)

Two-tier animation system: build-time generation during `create`, on-demand generation at runtime.

## Authentication

API key read from `~/.envrc`:
```bash
export OMNILOTTIE_API_KEY="your-key-here"
```

The `create` flow reads this env var when calling Lambda.ai. The runtime `LottieService` reads it from the app's environment (injected via Tuist config or entitlements).

## Build-Time Pipeline

During the `create` phase:

1. Thinking-graph determines which animations the app needs based on strategy + screen inventory
2. For each animation, generate a prompt using the strategy-specific templates below
3. Call Lambda.ai OmniLottie API
4. Save returned Lottie JSON to `Resources/Animations/<name>.lottie`
5. Register in asset catalog via Tuist config `resources: ["Resources/**"]`
6. Generate `LottieManifest.swift`:

```swift
enum LottieManifest: String, CaseIterable {
    case onboardingWelcome = "onboarding-welcome"
    case onboardingFeature = "onboarding-feature"
    case emptyStateDefault = "empty-state-default"
    case celebrationSuccess = "celebration-success"
    case ambientBackground = "ambient-background"
    // ... generated per app
}
```

## Prompt Templates Per Strategy

### Editorial
| Use | Prompt template |
|---|---|
| Onboarding | "flowing editorial page turn, rich saturated [palette], magazine feel, smooth transition, 3s loop" |
| Empty state | "graceful editorial swoosh, minimal line art, [primary color], inviting, 4s loop" |
| Celebration | "confetti burst with editorial flair, [palette], bold and confident, 2s one-shot" |
| Ambient bg | "slow parallax layers, [palette] gradients, depth motion, dreamy, 8s seamless loop" |

### Spatial
| Use | Prompt template |
|---|---|
| Onboarding | "ethereal floating particles, soft [palette] gradients, zen, weightless, 5s loop" |
| Empty state | "gentle atmospheric drift, muted [palette], calm, contemplative, 6s loop" |
| Celebration | "radiant glow expanding outward, warm [palette], peaceful triumph, 3s one-shot" |
| Ambient bg | "ambient atmospheric orbs, [palette], soft focus, meditative breathing rhythm, 10s seamless loop" |

### Cinematic
| Use | Prompt template |
|---|---|
| Onboarding | "precise geometric morph, clean [palette] lines, satisfying snap, 2s loop" |
| Empty state | "minimal line drawing animates in, [primary color], architectural, 3s one-shot" |
| Celebration | "sharp checkmark draws with kinetic energy, [palette], decisive, 1.5s one-shot" |
| Ambient bg | "subtle grid pulse, monochrome [palette], understated, rhythmic, 6s seamless loop" |

Always include in every prompt:
- "no text, no words, no letters"
- Exact hex colors from the app's ColorTokens
- "transparent background" unless it's a full-screen ambient animation
- Target duration and loop behavior

## On-Demand Runtime Pipeline

### LottieService

```swift
actor LottieService {
    static let shared = LottieService()

    private let cache = DiskCache(name: "lottie-animations")
    private let apiKey: String

    init() {
        self.apiKey = ProcessInfo.processInfo.environment["OMNILOTTIE_API_KEY"] ?? ""
    }

    func animation(for prompt: String, theme: ThemeConfig) async throws -> Data {
        let key = cacheKey(prompt: prompt, theme: theme)

        // Check disk cache
        if let cached = cache.load(key: key) {
            return cached
        }

        // Call Lambda.ai
        let json = try await generateAnimation(prompt: prompt)
        cache.save(key: key, data: json)
        return json
    }

    func prefetch(prompts: [String], theme: ThemeConfig) async {
        for prompt in prompts {
            let key = cacheKey(prompt: prompt, theme: theme)
            if cache.exists(key: key) { continue }
            do {
                let json = try await generateAnimation(prompt: prompt)
                cache.save(key: key, data: json)
            } catch {
                // Prefetch failures are non-fatal
                continue
            }
        }
    }

    private func generateAnimation(prompt: String) async throws -> Data {
        var request = URLRequest(url: URL(string: "https://cloud.lambda.ai/api/v1/omnilottie/generate")!)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONEncoder().encode(["prompt": prompt])
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
            throw LottieServiceError.generationFailed
        }
        return data
    }

    private func cacheKey(prompt: String, theme: ThemeConfig) -> String {
        let input = "\(prompt)-\(theme.hashValue)"
        return input.data(using: .utf8)!.base64EncodedString()
    }

    enum LottieServiceError: Error {
        case generationFailed
    }
}
```

### DiskCache helper

```swift
struct DiskCache {
    let directory: URL

    init(name: String) {
        let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        self.directory = caches.appendingPathComponent(name)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    }

    func load(key: String) -> Data? {
        try? Data(contentsOf: directory.appendingPathComponent(key))
    }

    func save(key: String, data: Data) {
        try? data.write(to: directory.appendingPathComponent(key))
    }

    func exists(key: String) -> Bool {
        FileManager.default.fileExists(atPath: directory.appendingPathComponent(key).path)
    }
}
```

## Fallback Chain

If OmniLottie is unavailable (no API key, offline, rate limited):

1. Check bundled build-time animations first (LottieManifest)
2. Fall back to native Canvas animations from `native-animations.md`:
   - Ambient → `WaveAnimation` or `FloatingParticles`
   - Loading → `PulseAnimation` or `LoadingDots`
   - Celebration → `ConfettiEffect`
   - Empty state → `FloatingParticles` with text overlay
3. Never show a blank space — always have a native fallback

## What Uses OmniLottie vs. Native Canvas

| Use case | Source | Reason |
|---|---|---|
| Onboarding stories, branded celebrations, character motion | OmniLottie build-time | Complex; Canvas can't match quality |
| Ambient looping backgrounds | OmniLottie build-time or on-demand | Richer than Canvas sine waves |
| Per-card contextual backgrounds, seasonal themes | OmniLottie on-demand | Content-dependent, can't prebuild |
| Button spray, glow, shake, bounce | Native Canvas | Must be instant, zero latency |
| Loading (pulse, dots, skeleton) | Native Canvas | Must work offline |
| Confetti | Either | OmniLottie for polish, Canvas as fallback |

## SPM Dependency

Add lottie-ios for playback:
```swift
// In Tuist Project.swift dependencies:
.external(name: "Lottie")

// In Package.swift (Tuist external dependencies):
.package(url: "https://github.com/airbnb/lottie-ios", from: "4.5.0")
```

Usage in SwiftUI:
```swift
import Lottie

LottieView(animation: try? .from(data: animationData))
    .playing(loopMode: .loop)
    .frame(height: 200)
```
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-ios/references/omnilottie.md
git commit -m "feat(premium-ios): add omnilottie.md — Lambda.ai Lottie generation pipeline"
```

---

## Task 3: Rewrite premium-design-system.md

**Files:**
- Modify: `plugins/premium-ios/references/premium-design-system.md`

- [ ] **Step 1: Read the current file**

Read the full contents of `plugins/premium-ios/references/premium-design-system.md`.

- [ ] **Step 2: Rewrite with strategy system**

Keep the existing token quick-reference table, theme presets table, and typography section. Add:

1. New section at top: **Visual Strategy** — explain the three strategies, link to `visual-strategies.md`, show `VisualStrategy` enum
2. Add `strategy` to ThemeManager integration description
3. Update **Animation Integration Points** section to include OmniLottie alongside native Canvas, link to `omnilottie.md`
4. Update **What Makes It "Premium"** checklist — replace generic items with:
   - `[ ] Visual strategy selected by thinking-graph and recorded in vault`
   - `[ ] Screen patterns use strategy-aware containers, not generic List/NavigationStack`
   - `[ ] Empty states use OmniLottie or Nova Canvas, never bare SF Symbols`
   - `[ ] Navigation chrome matches strategy (chromeless/glass/minimal), not system default`
   - `[ ] Thinking-graph decided per-screen whether native or custom controls fit`
5. Remove any text that implies `.listStyle(.insetGrouped)` or system toolbar as the default approach

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/references/premium-design-system.md
git commit -m "refactor(premium-ios): premium-design-system.md — add visual strategy system"
```

---

## Task 4: Rewrite native-components.md

**Files:**
- Modify: `plugins/premium-ios/references/native-components.md`

- [ ] **Step 1: Read the current file**

Read the full contents of `plugins/premium-ios/references/native-components.md`.

- [ ] **Step 2: Identify components to keep vs. replace**

**Keep unchanged** (strategy-agnostic primitives):
- PremiumCard (Sections 2)
- PremiumTextField (Section 3)
- PremiumBadge (Section 4)
- PremiumAvatar (Section 5)
- PremiumSkeleton + PremiumSkeletonCard (Section 6)
- ToastManager + PremiumToast + ToastContainer (Section 7)
- Native controls note (Section 8)
- PremiumProgressBar (Section 9)

**Remove entirely:**
- PremiumStatCard (Section 10) — replaced by StrategyDashboardCard

- [ ] **Step 3: Add strategy-aware components**

Append new sections after the existing primitives:

**Section 10: HeroHeader** — Full-bleed header with parallax scroll, background image or gradient, overlaid title. Used by editorial and spatial strategies for screen tops.

```swift
struct HeroHeader: View {
    let title: String
    var subtitle: String? = nil
    var backgroundImage: Image? = nil
    var height: CGFloat = 280

    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            if let backgroundImage {
                backgroundImage
                    .resizable()
                    .scaledToFill()
                    .frame(height: height)
                    .clipped()
            } else {
                LinearGradient(
                    colors: [colors.primary, colors.secondary],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
                .frame(height: height)
            }

            LinearGradient(colors: [.clear, colors.background.opacity(0.9)],
                           startPoint: .center, endPoint: .bottom)

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(title)
                    .typography(TypographyTokens.headingH1)
                    .foregroundStyle(.white)
                if let subtitle {
                    Text(subtitle)
                        .typography(TypographyTokens.bodyMedium)
                        .foregroundStyle(.white.opacity(0.8))
                }
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.bottom, Spacing.xl)
        }
        .frame(height: height)
    }
}
```

**Section 11: FloatingCard** — Card with depth effect. Shadow and scale shift based on scroll position. Used by spatial strategy.

```swift
struct FloatingCard<Content: View>: View {
    var depth: CGFloat = 0 // -1 to 1, driven by scroll offset
    @ViewBuilder let content: Content

    @Environment(\.colors) private var colors

    var body: some View {
        content
            .padding(Spacing.lg)
            .background(.ultraThinMaterial)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
            .shadow(color: .black.opacity(0.1 + abs(depth) * 0.1),
                    radius: 8 + abs(depth) * 8,
                    y: 4 + abs(depth) * 4)
            .scaleEffect(1.0 - abs(depth) * 0.03)
            .rotation3DEffect(.degrees(depth * 3), axis: (x: 1, y: 0, z: 0))
    }
}
```

**Section 12: StrategyEmptyState** — Empty state that always uses an animation or illustration.

```swift
struct StrategyEmptyState: View {
    let title: String
    let message: String
    var lottieAnimation: LottieManifest? = nil
    var illustration: Image? = nil
    var actionTitle: String? = nil
    var action: (() -> Void)? = nil

    @Environment(\.colors) private var colors

    var body: some View {
        VStack(spacing: Spacing.lg) {
            // Visual — never just an SF Symbol
            Group {
                if let lottieAnimation {
                    LottieView(animation: .named(lottieAnimation.rawValue))
                        .playing(loopMode: .loop)
                        .frame(width: 200, height: 200)
                } else if let illustration {
                    illustration
                        .resizable()
                        .scaledToFit()
                        .frame(height: 180)
                } else {
                    // Fallback: native ambient animation
                    FloatingParticles(count: 15, color: colors.primary.opacity(0.4))
                        .frame(width: 200, height: 200)
                }
            }

            VStack(spacing: Spacing.xs) {
                Text(title)
                    .typography(TypographyTokens.headingH3)
                    .foregroundStyle(colors.foreground)
                Text(message)
                    .typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foregroundSecondary)
                    .multilineTextAlignment(.center)
            }

            if let actionTitle, let action {
                Button(actionTitle, action: action)
                    .buttonStyle(PrimaryButtonStyle())
                    .frame(maxWidth: 200)
            }
        }
        .padding(Spacing.xxl)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
```

**Section 13: StrategyDashboardCard** — Replaces PremiumStatCard. Strategy-aware metric display.

```swift
struct StrategyDashboardCard: View {
    let title: String
    let value: String
    var trend: Double? = nil
    var backgroundImage: Image? = nil
    var lottieBackground: LottieManifest? = nil

    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        switch tokens.cardStyle {
        case .fullBleed:
            editorialCard
        case .floating:
            spatialCard
        case .elevated:
            cinematicCard
        }
    }

    // Editorial: full-bleed with background imagery
    private var editorialCard: some View {
        ZStack(alignment: .bottomLeading) {
            if let backgroundImage {
                backgroundImage.resizable().scaledToFill()
            } else {
                colors.primary.gradient
            }
            LinearGradient(colors: [.clear, .black.opacity(0.6)],
                           startPoint: .top, endPoint: .bottom)
            metricContent(foreground: .white)
        }
        .frame(height: 180)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
    }

    // Spatial: translucent with depth
    private var spatialCard: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            metricContent(foreground: colors.foreground)
        }
        .padding(Spacing.lg)
        .background(.ultraThinMaterial)
        .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
        .shadow(color: colors.primary.opacity(0.15), radius: 12, y: 6)
    }

    // Cinematic: clean with animated value
    private var cinematicCard: some View {
        PremiumCard(style: .elevated) {
            metricContent(foreground: colors.foreground)
        }
    }

    private func metricContent(foreground: Color) -> some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text(title)
                .typography(TypographyTokens.caption)
                .foregroundStyle(foreground.opacity(0.7))
            Text(value)
                .typography(TypographyTokens.headingH2)
                .foregroundStyle(foreground)
                .contentTransition(.numericText())
            if let trend {
                HStack(spacing: Spacing.xxs) {
                    Image(systemName: trend >= 0 ? "arrow.up.right" : "arrow.down.right")
                    Text(String(format: "%+.1f%%", trend))
                }
                .typography(TypographyTokens.caption)
                .foregroundStyle(trend >= 0 ? colors.success : colors.error)
            }
        }
        .padding(Spacing.lg)
    }
}
```

**Section 14: BrandedSettingsCard** — Settings preference group as a styled card.

```swift
struct BrandedSettingsCard<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    @Environment(\.colors) private var colors

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(title)
                .typography(TypographyTokens.caption)
                .foregroundStyle(colors.foregroundSecondary)
                .textCase(.uppercase)
                .tracking(0.8)
                .padding(.horizontal, Spacing.md)

            VStack(spacing: 0) {
                content
            }
            .background(colors.surface)
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))
            .elevation(ShadowTokens.level1)
        }
    }
}
```

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-ios/references/native-components.md
git commit -m "refactor(premium-ios): native-components.md — add strategy-aware components, remove PremiumStatCard"
```

---

## Task 5: Rewrite native-ui-kit.md

**Files:**
- Modify: `plugins/premium-ios/references/native-ui-kit.md`

- [ ] **Step 1: Read the current file**

Read the full contents of `plugins/premium-ios/references/native-ui-kit.md`.

- [ ] **Step 2: Rewrite screen patterns**

Keep:
- ButtonStyles section (PrimaryButtonStyle, SecondaryButtonStyle, DestructiveButtonStyle, GhostButtonStyle) — mark as strategy-agnostic
- PremiumListRow — useful as a primitive inside custom collections
- PremiumChip — strategy-agnostic
- Feedback Components (PremiumLoadingOverlay, PremiumBanner)
- Accessibility Utilities (ReduceMotionModifier, checklist)

Remove entirely:
- Navigation Components section (SettingsRow) — replaced by BrandedSettingsCard in native-components.md
- Screen Patterns section (Settings, Dashboard, List) — replaced below

Add new **Screen Patterns** section that shows strategy-aware examples:

**Settings screen** — uses BrandedSettingsCard, profile hero, no `.listStyle(.insetGrouped)`:

```swift
struct SettingsScreen: View {
    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens
    @State private var notificationsEnabled = true

    var body: some View {
        ChromelessNavContainer(title: "Settings") {
            VStack(spacing: Spacing.lg) {
                // Profile hero
                HeroHeader(
                    title: "Jane Doe",
                    subtitle: "Premium Member",
                    height: 180
                )

                // Preference cards (not List rows)
                BrandedSettingsCard(title: "Preferences") {
                    settingsToggle("Notifications", icon: "bell.fill",
                                   iconColor: colors.info, isOn: $notificationsEnabled)
                    Divider().padding(.leading, Spacing.xl + Spacing.lg)
                    settingsNavRow("Appearance", icon: "paintbrush.fill",
                                   iconColor: colors.primary)
                }
                .padding(.horizontal, Spacing.lg)

                BrandedSettingsCard(title: "About") {
                    settingsNavRow("Privacy", icon: "lock.fill", iconColor: .green)
                    Divider().padding(.leading, Spacing.xl + Spacing.lg)
                    settingsNavRow("Help & Support", icon: "questionmark.circle.fill",
                                   iconColor: .orange)
                }
                .padding(.horizontal, Spacing.lg)
            }
            .padding(.bottom, Spacing.xxl)
        }
    }

    private func settingsToggle(_ title: String, icon: String,
                                 iconColor: Color, isOn: Binding<Bool>) -> some View {
        Toggle(isOn: isOn) {
            HStack(spacing: Spacing.md) {
                Image(systemName: icon)
                    .font(.body).foregroundStyle(.white)
                    .frame(width: 28, height: 28)
                    .background(iconColor)
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
                Text(title).typography(TypographyTokens.bodyMedium)
            }
        }
        .tint(colors.primary)
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }

    private func settingsNavRow(_ title: String, icon: String,
                                 iconColor: Color) -> some View {
        Button {
            // Navigate
        } label: {
            HStack(spacing: Spacing.md) {
                Image(systemName: icon)
                    .font(.body).foregroundStyle(.white)
                    .frame(width: 28, height: 28)
                    .background(iconColor)
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.sm))
                Text(title).typography(TypographyTokens.bodyMedium)
                    .foregroundStyle(colors.foreground)
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(colors.foregroundSecondary.opacity(0.5))
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.vertical, Spacing.md)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
```

**Dashboard screen** — uses StrategyDashboardCard, no LazyVGrid:

```swift
struct DashboardScreen: View {
    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        ChromelessNavContainer(title: "Dashboard") {
            switch tokens.collectionStyle {
            case .magazine:
                editorialDashboard
            case .floatingDepth:
                spatialDashboard
            case .staggeredReveal:
                cinematicDashboard
            }
        }
    }

    private var editorialDashboard: some View {
        // Full-bleed cards, swipeable
        ScrollView(.horizontal, showsIndicators: false) {
            LazyHStack(spacing: Spacing.md) {
                StrategyDashboardCard(title: "Sessions", value: "1,284",
                    trend: 12.5, backgroundImage: Image("metric-bg-1"))
                StrategyDashboardCard(title: "Revenue", value: "$4,291",
                    trend: -3.2, backgroundImage: Image("metric-bg-2"))
            }
            .padding(.horizontal, Spacing.lg)
        }
        .frame(height: 200)
    }

    private var spatialDashboard: some View {
        VStack(spacing: Spacing.md) {
            StrategyDashboardCard(title: "Sessions", value: "1,284", trend: 12.5)
            StrategyDashboardCard(title: "Revenue", value: "$4,291", trend: -3.2)
        }
        .padding(.horizontal, Spacing.lg)
    }

    private var cinematicDashboard: some View {
        VStack(spacing: Spacing.md) {
            StrategyDashboardCard(title: "Sessions", value: "1,284", trend: 12.5)
                .staggered(index: 0)
            StrategyDashboardCard(title: "Revenue", value: "$4,291", trend: -3.2)
                .staggered(index: 1)
        }
        .padding(.horizontal, Spacing.lg)
    }
}
```

**Collection screen** — uses strategy-aware items with matchedGeometryEffect, no List/NavigationLink:

```swift
struct CollectionScreen: View {
    let items: [Item]
    @Namespace private var heroNamespace
    @State private var selectedItem: Item? = nil
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        ChromelessNavContainer(title: "Items") {
            ScrollView {
                LazyVStack(spacing: Spacing.md) {
                    ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                        collectionItem(item, index: index)
                            .onTapGesture {
                                withAnimation(AnimationTokens.springSmooth) {
                                    selectedItem = item
                                }
                            }
                    }
                }
                .padding(.horizontal, Spacing.lg)
            }
        }
    }

    @ViewBuilder
    private func collectionItem(_ item: Item, index: Int) -> some View {
        switch tokens.collectionStyle {
        case .magazine:
            // Editorial: full-width card with hero image
            ZStack(alignment: .bottomLeading) {
                if let image = item.heroImage {
                    image.resizable().scaledToFill().frame(height: 220).clipped()
                }
                LinearGradient(colors: [.clear, .black.opacity(0.7)],
                               startPoint: .center, endPoint: .bottom)
                Text(item.title)
                    .typography(TypographyTokens.headingH3)
                    .foregroundStyle(.white)
                    .padding(Spacing.lg)
            }
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl))
            .matchedGeometryEffect(id: item.id, in: heroNamespace)

        case .floatingDepth:
            // Spatial: floating card
            FloatingCard {
                HStack {
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(item.title).typography(TypographyTokens.bodyMedium)
                        if let subtitle = item.subtitle {
                            Text(subtitle).typography(TypographyTokens.caption)
                        }
                    }
                    Spacer()
                }
            }
            .matchedGeometryEffect(id: item.id, in: heroNamespace)

        case .staggeredReveal:
            // Cinematic: clean row with staggered reveal
            PremiumCard(style: .elevated) {
                HStack {
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(item.title).typography(TypographyTokens.bodyMedium)
                        if let subtitle = item.subtitle {
                            Text(subtitle).typography(TypographyTokens.caption)
                        }
                    }
                    Spacer()
                }
            }
            .staggered(index: index)
            .matchedGeometryEffect(id: item.id, in: heroNamespace)
        }
    }
}
```

Add note at top of Screen Patterns section:

```markdown
## Screen Patterns

Every screen uses `ChromelessNavContainer` (from `visual-strategies.md`) and reads
`@Environment(\.strategyTokens)` to select the right layout. Thinking-graph decides
per-screen whether native controls (List, TabView, .searchable) are acceptable.
The patterns below show the strategy-aware approach. For screens where thinking-graph
selects native controls, use standard SwiftUI with `.tint(colors.primary)`.
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/references/native-ui-kit.md
git commit -m "refactor(premium-ios): native-ui-kit.md — strategy-aware screen patterns"
```

---

## Task 6: Update create.md

**Files:**
- Modify: `plugins/premium-ios/references/create.md`

- [ ] **Step 1: Read the current file**

Read the full contents of `plugins/premium-ios/references/create.md`.

- [ ] **Step 2: Add strategy selection step**

After Step 1 (Detection), insert new **Step 2: Visual Strategy Selection**:

```markdown
## Step 2: Visual Strategy Selection

Use thinking-graph to select the visual strategy before creating any components.

### 2.1 Invoke Thinking-Graph

Record a `decision` node using the `think` tool with:
- **Input:** product-marketing-context (app category, audience, content type, competitive landscape)
- **Reasoning:** Match against strategy criteria from `references/visual-strategies.md`
- **Output:** `"Visual strategy: [editorial|spatial|cinematic] — [reasoning]"`

### 2.2 Configure Strategy

Add `VisualStrategy` enum and `StrategyTokens` from `references/visual-strategies.md` to the design system.
Add `.strategy` property to `ThemeManager`.
Inject `StrategyTokens` via environment in `ThemeProvider`.

### 2.3 Record Decision

Use `learn` tool to persist the strategy decision to the Obsidian vault:
- Type: `decision`
- Content: the strategy choice and reasoning
- This ensures future sessions know why this strategy was chosen
```

Renumber subsequent steps (old Step 2 → Step 3, etc.).

- [ ] **Step 3: Update animation step to include OmniLottie**

In the animation creation step (now Step 4), add after the existing native animation content:

```markdown
### OmniLottie Build-Time Generation

After creating native Canvas animations, generate polished Lottie animations via Lambda.ai:

1. Thinking-graph determines which screens need OmniLottie (onboarding, empty states, ambient backgrounds, celebrations)
2. Generate prompts using strategy-specific templates from `references/omnilottie.md`
3. Call Lambda.ai API, save to `Resources/Animations/`
4. Generate `LottieManifest.swift`
5. Add `lottie-ios` SPM dependency

For on-demand runtime animations, implement `LottieService` actor from `references/omnilottie.md`.
```

- [ ] **Step 4: Update navigation step to use strategy system**

In Step 7 (Navigation & Chrome), replace the existing content with:

```markdown
## Step 8: Navigation & Chrome (Strategy-Aware)

Use thinking-graph to decide per-screen whether native or custom navigation fits.

### 8.1 Per-Screen Navigation Decision

For each screen, thinking-graph records:
- `"Navigation for [screen]: native — [reasoning]"` or
- `"Navigation for [screen]: strategy-custom — [reasoning]"`

### 8.2 Strategy-Aware Chrome

For screens that use custom navigation, apply `ChromelessNavContainer` from `references/visual-strategies.md`:
- Editorial → parallax hero headers
- Spatial → floating glass headers
- Cinematic → minimal morphing titles

### 8.3 Tab Bar Decision

Thinking-graph decides: standard tab bar, floating pill, page swipe, or drawer.
Criteria: number of sections, content type, competitive needs.
```

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-ios/references/create.md
git commit -m "refactor(premium-ios): create.md — add strategy selection + OmniLottie steps"
```

---

## Task 7: Update bedrock-assets.md

**Files:**
- Modify: `plugins/premium-ios/references/bedrock-assets.md`

- [ ] **Step 1: Read the current file**

Read the full contents of `plugins/premium-ios/references/bedrock-assets.md`.

- [ ] **Step 2: Add OmniLottie section**

Append after the existing Nova Canvas content:

```markdown
## OmniLottie Animations (Lambda.ai)

In addition to static illustrations (Nova Canvas), generate animated assets via OmniLottie.
See `references/omnilottie.md` for the full integration guide.

### When to use OmniLottie vs Nova Canvas

| Need | Tool |
|---|---|
| Static illustration (onboarding, feature header, error) | Nova Canvas |
| Static icon set (tab bar, settings, features) | Nova Canvas |
| Animated onboarding, celebrations, ambient backgrounds | OmniLottie |
| Looping animated backgrounds for cards/screens | OmniLottie |
| Contextual on-demand animations | OmniLottie (runtime) |

### Prompt Consistency

When generating both Nova Canvas stills and OmniLottie animations for the same app:
- Use identical color palette hex values in both prompt sets
- Use matching style keywords ("minimal", "editorial", "geometric", etc.)
- Generate in the same session where possible for visual coherence
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/references/bedrock-assets.md
git commit -m "refactor(premium-ios): bedrock-assets.md — add OmniLottie alongside Nova Canvas"
```

---

## Task 8: Minor updates — theme engine, init, tuist, SKILL.md

**Files:**
- Modify: `plugins/premium-ios/references/native-theme-engine.md`
- Modify: `plugins/premium-ios/references/init.md`
- Modify: `plugins/premium-ios/references/tuist-config.md`
- Modify: `plugins/premium-ios/skills/premium-ios/SKILL.md`

- [ ] **Step 1: Add strategy property to ThemeManager in native-theme-engine.md**

In the `ThemeManager` class, add after the `currentTheme` property:

```swift
var strategy: VisualStrategy = .cinematic
```

Add to `setTheme`:
```swift
func setStrategy(_ strategy: VisualStrategy) {
    self.strategy = strategy
    UserDefaults.standard.set(strategy.rawValue, forKey: "visualStrategy")
}
```

Add to `restoreFromDefaults`:
```swift
if let raw = UserDefaults.standard.string(forKey: "visualStrategy"),
   let strategy = VisualStrategy(rawValue: raw) {
    self.strategy = strategy
}
```

Add a computed property:
```swift
var strategyTokens: StrategyTokens {
    StrategyTokens(strategy: strategy)
}
```

In the ThemeProvider section, add `.environment(\.strategyTokens, themeManager.strategyTokens)` alongside the existing `.environment(\.colors, ...)`.

- [ ] **Step 2: Add lottie-ios to init.md**

In the SPM dependencies section, add after the existing Factory and Nuke entries:

```swift
.external(name: "Lottie"),  // OmniLottie playback
```

- [ ] **Step 3: Add lottie-ios to tuist-config.md**

In the Project.swift template `dependencies` array, add:

```swift
.external(name: "Lottie"),
```

In the Package.swift external dependencies (if shown), add:

```swift
.package(url: "https://github.com/airbnb/lottie-ios", from: "4.5.0"),
```

- [ ] **Step 4: Update SKILL.md router description**

Change the `create` row in the sub-commands table:

From:
```
| create | `references/create.md` | Design system, animations, icons, paywall, App Intents, widgets |
```

To:
```
| create | `references/create.md` | Visual strategy, design system, OmniLottie animations, icons, paywall, App Intents, widgets |
```

Update the interactive menu item 4:
```
> 4. create        — Visual strategy, design system, OmniLottie animations, icons, paywall, App Intents, widgets
```

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-ios/references/native-theme-engine.md \
      plugins/premium-ios/references/init.md \
      plugins/premium-ios/references/tuist-config.md \
      plugins/premium-ios/skills/premium-ios/SKILL.md
git commit -m "refactor(premium-ios): theme engine, init, tuist, SKILL.md — strategy + lottie-ios"
```

---

## Task 9: Verify and push

- [ ] **Step 1: Verify all files exist and are non-empty**

```bash
wc -l plugins/premium-ios/references/visual-strategies.md \
      plugins/premium-ios/references/omnilottie.md \
      plugins/premium-ios/references/premium-design-system.md \
      plugins/premium-ios/references/native-components.md \
      plugins/premium-ios/references/native-ui-kit.md \
      plugins/premium-ios/references/create.md \
      plugins/premium-ios/references/bedrock-assets.md \
      plugins/premium-ios/references/native-theme-engine.md \
      plugins/premium-ios/references/init.md \
      plugins/premium-ios/references/tuist-config.md \
      plugins/premium-ios/skills/premium-ios/SKILL.md
```

Verify no file is suspiciously short (the new files should be 200+ lines, rewritten files should be within 20% of their original length).

- [ ] **Step 2: Check for dangling references**

Grep for any remaining references to removed components:

```bash
grep -rn "PremiumStatCard\|SettingsRow\|PremiumSectionHeader\|\.listStyle(.insetGrouped)\|\.searchable\|\.navigationTitle" \
  plugins/premium-ios/references/ plugins/premium-ios/skills/
```

Any matches outside of "when native is acceptable" context notes should be fixed.

- [ ] **Step 3: Push**

```bash
git push
```
