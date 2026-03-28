# Premium iOS Visual Strategy System

Kill generic SwiftUI patterns. Replace them with a strategy-aware design system where thinking-graph reasons about visual identity per-app, OmniLottie generates polished animations, and no screen looks "out of the box."

## Problem

The current premium-ios references produce apps that are well-tokenized but visually generic. The screen patterns section templates `List { Section { NavigationLink { SettingsRow } } }.listStyle(.insetGrouped)`, stat grids, "See All" headers, icon-badge settings rows, `.searchable` toolbars, and system `TabView`. These are hallmarks of tutorial-quality SwiftUI. A premium app should be unrecognizable as SwiftUI at first glance.

## 1. Visual Strategy System

Visual identity becomes a strategy that thinking-graph selects per-app. Every component, screen pattern, and navigation chrome reads the active strategy.

### Three strategies

| Strategy | Select when | Visual signature |
|---|---|---|
| **Editorial** | Content-heavy apps: media, social, news, blogs, podcasts | Full-bleed imagery, scroll-linked parallax, content IS the chrome, navigation hides until gesture reveals it |
| **Spatial** | Data/wellness/utility: health, weather, finance, meditation | Cards float over dynamic backgrounds, depth through blur and layering, information emerges from the environment |
| **Cinematic** | Productivity/creative tools: todo, notes, calendars, creative | Clean surfaces but every interaction has bespoke craft — custom state transitions, animated counters, the app feels different doing mundane things |

### Strategy selection

Automatic via thinking-graph. During the `create` flow:

1. Thinking-graph reads product-marketing-context (app category, target audience, content type, competitive landscape)
2. Emits a `decision` node: "Visual strategy: spatial — wellness app targeting mindful users, ambient data, competitors use generic List UI"
3. The decision is persisted to the Obsidian vault at `<project>/Decisions/`
4. User can override via `ThemeManager.strategy = .editorial`

### Strategy tokens

The existing `ColorTokens`, `TypographyTokens`, `SpacingTokens` are strategy-agnostic and stay unchanged. The strategy adds a layout and motion layer:

```swift
enum VisualStrategy: String, Codable {
    case editorial, spatial, cinematic
}

struct StrategyTokens {
    let strategy: VisualStrategy

    var headerStyle: HeaderStyle {
        switch strategy {
        case .editorial: .parallaxHero
        case .spatial: .floatingGlass
        case .cinematic: .minimalPill
        }
    }

    var cardStyle: CardStyle { ... }
    var navChrome: NavChromeStyle { ... }
    var transitionStyle: TransitionStyle { ... }
    var searchStyle: SearchStyle { ... }
    var tabStyle: TabStyle { ... }
    var collectionStyle: CollectionStyle { ... }
}
```

Injected via `@Environment(\.strategyTokens)` alongside existing `@Environment(\.colors)`.

## 2. Generic Pattern Replacements

Every default SwiftUI pattern gets strategy-aware alternatives. Thinking-graph decides per-screen whether native, customized, or fully custom — no blanket bans. A productivity app with 5 clear sections may genuinely benefit from a standard tab bar. A meditation app with 2 modes definitely doesn't.

### Decision criteria

For each screen pattern, thinking-graph evaluates:
- Does the native control serve this app's identity or undermine it?
- Number of items/sections
- Content type (media-heavy vs. utility)
- Competitive differentiation needs
- Whether the native control looks good with the chosen theme

The references present all three options (native with tint, customized chrome, fully custom) for each pattern. Thinking-graph picks.

### 2.1 Navigation — Chromeless by default

**Killed:** `NavigationStack` with `.navigationTitle` and system `.toolbar {}`

**Replacement:** Strategy-dependent chrome container.

| Strategy | Header | Back nav | Toolbar |
|---|---|---|---|
| Editorial | Content title inline over hero image, fades on scroll, no system nav bar | Custom back chevron overlaid on content | Contextual actions float as pills over content |
| Spatial | Glass-blurred title bar gains opacity on scroll | System back gesture preserved, custom glass back button | Actions in floating glass bar at bottom |
| Cinematic | Minimal text title morphs size/position on scroll | Subtle animated back arrow | Actions revealed by long-press or swipe, not always visible |

A `ChromelessNavContainer` wraps each screen and reads the strategy. No view calls `.navigationTitle()` or `.toolbar {}` directly unless thinking-graph explicitly decides the native pattern fits.

### 2.2 Search — Inline hero, not toolbar

**Killed:** `.searchable(text:)`, system search bar in toolbar

**Replacement:**

| Strategy | Search UX |
|---|---|
| Editorial | Large search field in parallax header, collapses to pill on scroll, results overlay with blur backdrop |
| Spatial | Floating glass pill expands into full-screen search overlay with animated results |
| Cinematic | Search field slides down from top with spring animation, results filter in-place with staggered fade |

All three use a custom `PremiumSearchField`. Native `.searchable` only if thinking-graph decides it fits (e.g. a utility list where users expect system search behavior).

### 2.3 Collections — No more List

**Killed:** `List { ForEach { NavigationLink { PremiumListRow } } }`, `LazyVGrid` stat grids

**Replacement:** `ScrollView` with strategy-dependent item layouts.

| Strategy | Collection style |
|---|---|
| Editorial | Full-width content cards with hero images, magazine-style variable heights, parallax per card |
| Spatial | Floating cards with depth (shadow + scale on scroll position), slight tilt via `rotation3DEffect` |
| Cinematic | Clean rows with staggered animated reveal on appearance, subtle scale on press, morphing transitions to detail |

Items use `matchedGeometryEffect` for hero transitions. No `NavigationLink` — custom presentation logic per strategy.

### 2.4 Settings — Branded experience

**Killed:** `SettingsView` with `List { Section { SettingsRow } }.listStyle(.insetGrouped)`

**Replacement:** Settings as a designed screen:
- Profile hero card at top (avatar, name, subscription status) with background image or gradient
- Preference groups as styled cards, not list sections
- Visual toggles with custom styling where warranted
- Theme preview inline — tapping appearance shows live preview, not a navigation push
- Strategy-dependent: editorial scrolls over blurred profile photo, spatial uses glass cards, cinematic uses animated section reveals

### 2.5 Dashboards — No stat grids

**Killed:** `PremiumStatCard` in `LazyVGrid(columns: 2)`

**Replacement:**

| Strategy | Dashboard expression |
|---|---|
| Editorial | Full-bleed metric cards with Nova Canvas backgrounds, horizontal swipe between metrics |
| Spatial | Floating translucent metric bubbles over dynamic OmniLottie ambient background, tap to expand |
| Cinematic | Animated counters that roll up on appear, bespoke micro-charts inline, custom transition per metric |

### 2.6 Empty states — Illustrated, never bare

**Killed:** `PremiumEmptyState` (SF Symbol + text + button)

**Replacement:** Every empty state uses either:
- An OmniLottie animation (build-time generated, themed to palette)
- A Nova Canvas illustration
- A native `FloatingParticles` or `WaveAnimation` as ambient backdrop with text overlay

Never a lone SF Symbol. Empty states should feel like a moment of delight, not a placeholder.

### 2.7 Tab bar — Strategy-dependent

**Killed:** System `TabView` as the only option

**Replacement:** Three options, thinking-graph selects:

| Option | When |
|---|---|
| Native tab bar with tint | Utility apps with 4-5 clear sections where users expect standard iOS tabs |
| Customized chrome | Floating glass pill, minimal dots, or custom icon bar — when the app benefits from a distinct feel |
| No tab bar | Page-swipe with indicators, drawer, or gesture nav — when content should fill the screen |

Tab bar icons: custom (Nova Canvas) when the tab bar is part of the brand identity, SF Symbols when thinking-graph decides standard icons serve better.

## 3. OmniLottie Integration

Two-tier animation system using Lambda.ai's OmniLottie API.

### Build-time generation

During the `create` phase:

1. Thinking-graph determines which animations the app needs based on strategy + screen inventory
2. Skill generates OmniLottie prompts including theme palette, strategy keywords, target use
3. Calls Lambda.ai API with `OMNILOTTIE_API_KEY` from `~/.envrc`
4. Saves Lottie JSON to `Resources/Animations/`
5. Registers in asset catalog via Tuist config
6. Generates `LottieManifest.swift` enum mapping animation names to files

Prompt templates per strategy:

| Strategy | Prompt style |
|---|---|
| Editorial | "flowing editorial transition, rich colors, [palette], magazine feel, seamless loop, 3s" |
| Spatial | "ambient atmospheric particles, soft gradients, [palette], meditative, seamless loop, 5s" |
| Cinematic | "precise geometric morph, clean lines, [palette], satisfying motion, seamless loop, 2s" |

### On-demand generation

A `LottieService` actor in the app:

```swift
actor LottieService {
    static let shared = LottieService()

    func animation(for prompt: String, theme: ThemeConfig) async throws -> LottieAnimation {
        let key = cacheKey(prompt: prompt, theme: theme)
        if let cached = diskCache.load(key) { return cached }
        let json = try await lambdaAPI.generate(prompt: prompt)
        diskCache.save(key, json)
        return try LottieAnimation(json: json)
    }
}
```

- Cache keyed by prompt hash + theme hash
- Invalidated on theme change
- Fallback to native Canvas animations if API unavailable or offline
- Background prefetch during idle time for likely-needed animations

### What goes where

| Use case | Source | Reason |
|---|---|---|
| Onboarding stories, branded celebrations, character motion | OmniLottie build-time | Complex, Canvas can't match quality |
| Ambient looping backgrounds for spatial cards, editorial parallax layers | OmniLottie build-time or on-demand | Richer than Canvas sine waves |
| Contextual per-card backgrounds, seasonal/dynamic themes | OmniLottie on-demand | Content-dependent, can't prebuild |
| Button spray, glow, shake, bounce micro-interactions | Native Canvas | Must be instant, no network dependency |
| Loading indicators (pulse, dots, skeleton shimmer) | Native Canvas | Must work offline, zero latency |
| Confetti/particles | Either | OmniLottie for build-time polish, Canvas as fallback |

### Dependency

`lottie-ios` (Airbnb) added to SPM dependencies. This is the one UI dependency — justified because hand-rolling a Lottie renderer is impractical.

## 4. Thinking-Graph Integration Points

### Decision points (thinking-graph reasons)

| Decision | Inputs | Node type |
|---|---|---|
| Strategy selection | Product-marketing-context: category, audience, content type, competitive landscape | `decision` |
| Per-pattern native vs. custom | Strategy + screen purpose + item count + content type | `decision` |
| OmniLottie prompt design | Strategy + palette + target use + brand personality | `insight` (reusable across screens) |
| Animation tier (build-time vs. on-demand) | Whether content is static or dynamic | `decision` |
| Component complexity | Does this screen need full custom or does strategy-adjusted standard suffice? | `thought` |

### Execution points (skill just does it)

- Generating design tokens from chosen palette
- Calling Lambda.ai API with finalized prompts
- Scaffolding files from strategy-aware templates
- Registering Lottie assets in Tuist config
- Running Axiom audit agents

### Knowledge persistence

Key decisions flow to the Obsidian vault via the learn tool:
- Strategy choice + reasoning → `<project>/Decisions/`
- OmniLottie prompt patterns that worked → `<project>/Patterns/`
- Per-screen native-vs-custom decisions → `<project>/Decisions/`

This means returning to a project months later, the vault records why the app uses spatial strategy with a standard tab bar but custom search.

## 5. Reference File Changes

### Files to rewrite

| File | Change |
|---|---|
| `native-ui-kit.md` | Replace generic screen patterns with strategy-aware patterns showing all three variants per pattern, with thinking-graph decision points for each |
| `native-components.md` | Replace `PremiumStatCard`, `PremiumListRow`, `PremiumEmptyState`, `SettingsRow`, `PremiumSectionHeader` with strategy-aware components: `HeroHeader`, `FloatingCard`, `ParallaxScrollContainer`, `ChromelessNavContainer`, `PremiumSearchOverlay`, `BrandedSettingsCard` |
| `premium-design-system.md` | Add visual strategy system, strategy tokens, `VisualStrategy` enum, thinking-graph integration points, OmniLottie in the animation integration section |
| `create.md` | Rewrite steps: strategy selection via thinking-graph (new Step 2), OmniLottie generation pipeline (new Step 3 alongside existing animation creation), strategy-aware screen scaffolding (updated Steps 7+) |
| `bedrock-assets.md` | Add OmniLottie section: Lambda.ai API reference, prompt templates per strategy, build-time vs on-demand workflow, caching strategy |

### New files to create

| File | Purpose |
|---|---|
| `references/visual-strategies.md` | Complete spec for all three strategies. Per-strategy definitions for: nav chrome, search, collections, settings, dashboards, empty states, tabs. Includes thinking-graph decision criteria for every pattern. |
| `references/omnilottie.md` | Lambda.ai API integration: authentication (reads `OMNILOTTIE_API_KEY` from env), prompt engineering per strategy, build-time pipeline, runtime `LottieService` actor, disk caching, native Canvas fallback chain |

### Files unchanged

- `native-design-tokens.md` — color/spacing/typography tokens are strategy-agnostic
- `native-theme-engine.md` — gains a `.strategy` property but engine stays
- `native-animations.md` — native Canvas stays as micro-interaction + offline fallback layer
- `native-chrome-theming.md` — gets a pointer to visual-strategies.md, Liquid Glass details stay
- `mvi-pattern.md`, `storekit-config.md`, `tuist-config.md` — architecture concerns, not visual

### SKILL.md update

Router description updated. `create` sub-command changes from "Design system, animations, icons, paywall, App Intents, widgets" to "Visual strategy, design system, OmniLottie animations, icons, paywall, App Intents, widgets".

### Dependency addition

`lottie-ios` added to SPM dependencies in `tuist-config.md` and `init.md`.
