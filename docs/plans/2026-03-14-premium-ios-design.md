# Premium iOS Plugin Design

## Overview

A single orchestrator plugin for the feeling-mindful marketplace that transforms any iOS project into a premium, production-ready app. Handles infrastructure (Tuist), architecture (MVI + Factory), design system (tokens, theming, animations), monetization (StoreKit 2), and asset generation (AWS Bedrock Nova Canvas/Titan).

Works for both new and existing projects.

## Plugin Structure

```
plugins/premium-ios/
├── .claude-plugin/
│   └── plugin.json           # Metadata, mcpServers (sequential-thinking)
├── skills/
│   └── premium-ios-setup/
│       └── SKILL.md           # Master orchestrator skill
├── references/
│   ├── mvi-pattern.md         # MVI architecture guide with Factory DI
│   ├── premium-design-system.md  # Design tokens, typography, color, animation
│   ├── tuist-config.md        # Tuist manifest templates
│   ├── storekit-config.md     # StoreKit 2 subscription setup
│   └── bedrock-assets.md      # Nova Canvas/Titan illustration generation
└── setup.sh                   # Installs CLI tools (google-font-downloader, fonttools)
```

## Dependencies

Six SPM libraries, chosen to maximize coverage with minimal dependency count:

| Library | Purpose | Replaces |
|---------|---------|----------|
| SwiftUI-Design-System-Pro | Tokens, 50+ components, theme engine, skeleton loading, toasts | ComponentsKit + SkeletonUI + DSKit |
| Lottie | Rich animations: onboarding, loading, celebrations | — |
| Pow | Micro-interactions, transitions, particle effects | — |
| Factory | Dependency injection (new projects); adaptive DI for existing | — |
| Nuke | Image loading/caching for Bedrock-generated assets | — |
| swiftui-navigation-transitions | Custom NavigationStack push/pop/sheet transitions | — |

**Risk mitigation:** SwiftUI-Design-System-Pro has low adoption (13 stars, 1 contributor, failing CI). The v2.0.0 SPM tag does not exist -- use `branch: "main"` or `from: "1.0.0"`. The plugin includes `references/design-system-pro-api.md` with a complete API reference and a "Build Your Own Fallback" section that provides a custom token layer using the same patterns (8pt grid, semantic colors, type scale) without the third-party dependency. The orchestrator checks library availability in Phase 1.2 before proceeding.

## Orchestrator Flow

### Phase 1 — Infrastructure Setup

1. **Install Tuist skills** if missing (via `/find-skills tuist`)
2. **Setup Tuist project config** — Project.swift with:
   - Development team ID (persisted across `tuist generate`)
   - Code signing configuration
   - Tuist cache enabled
   - All 6 SPM dependencies in `Tuist/Package.swift`
3. **Configure CLAUDE.md** — Set `tuist install`, `tuist generate`, `tuist build`, `tuist test` as standard commands
4. **Verify** — Run `tuist generate` to confirm clean build

### Phase 2 — Architecture (MVI + Factory)

5. **Detect project state** — New vs existing, current architecture
6. **DI pattern selection:**
   - New projects: Factory (batteries-included, SwiftUI-friendly)
   - Existing projects: Claude evaluates current patterns and recommends
7. **MVI refactor** using sequential-thinking MCP + `/axiom:ask`:
   ```
   Feature/
   ├── FeatureModel.swift      # @Observable state, pure data
   ├── FeatureIntent.swift     # Actions enum + handler with @Injected services
   ├── FeatureView.swift       # Pure SwiftUI, sends intents, reads model
   └── FeatureContainer.swift  # Wires model + intent, provides to view
   ```

### Phase 3 — Premium Design System

8. **Design system creation** via sequential-thinking + brainstorming:
   - Category-agnostic token system using SwiftUI-Design-System-Pro
   - Three theme presets mapped to DesignSystemPro themes:
     - `serene` (wellness) → Ocean/Forest preset base
     - `bold` (finance/SaaS) → Dark theme base
     - `vivid` (lifestyle) → Sunset/Lavender preset base
   - Custom theme support via `WhiteLabelConfiguration`

9. **Lottie + Pow integration** via sequential-thinking:
   - Lottie: onboarding flows, loading skeletons, success/error states, empty states, celebration moments
   - Pow: screen transitions (`.movingParts`), button feedback (`.highlight`, `.spray`), pull-to-refresh, tab switching
   - Animation tokens from DesignSystemPro control timing curves

10. **Typography + custom assets** via sequential-thinking:
    - Download third-party Google Fonts via `google-font-downloader` skill
    - Convert woff2 → ttf, register in Info.plist via Tuist config
    - Map custom fonts to DesignSystemPro typography tokens

11. **Illustration optimization** via sequential-thinking:
    - AWS Bedrock Nova Canvas prompt templates for consistent illustration style
    - Asset categories: onboarding, empty states, feature headers, error states
    - Nuke for caching generated assets
    - Style guide ensures visual consistency across generated images

### Phase 4 — Monetization & Polish

12. **StoreKit 2 setup:**
    - `.storekit` configuration file with subscription groups
    - `StoreManager` using Factory DI for testability
    - Paywall view using premium design system tokens + Lottie animations
    - Transaction handling, restore purchases, receipt validation

13. **Tuist completeness:**
    - All signing, capabilities, entitlements populated
    - `tuist generate` works without manual Xcode setup
    - Build configurations (Debug, Release, Staging)

### Phase 5 — Audit

14. **Run `/axiom:audit`** — Final quality check across:
    - Concurrency safety
    - Accessibility compliance
    - Performance patterns
    - Memory management
    - SwiftUI best practices

## MCP Servers Bundled

- **sequential-thinking** — Bundled in plugin.json for structured decision-making throughout the orchestration

## DI Pattern Details

### Factory (new projects)

```swift
extension Container {
    var networkService: Factory<NetworkServiceProtocol> {
        Factory(self) { URLSessionNetworkService() }
    }
    var authService: Factory<AuthServiceProtocol> {
        Factory(self) { FirebaseAuthService() }
            .singleton
    }
}

// In Intent handler
class FeatureIntent {
    @Injected(\.networkService) private var network
    @Injected(\.authService) private var auth
}
```

### Adaptive (existing projects)

Claude evaluates the existing DI approach and recommends:
- If using singletons/globals → migrate to Factory
- If using manual init injection → keep if clean, suggest Factory for new features
- If using another container (Swinject, Resolver) → keep, don't force migration

## Design Token Structure

```swift
// Using SwiftUI-Design-System-Pro tokens
ColorTokens.Accent.primary          // Brand color
ColorTokens.Background.primary      // Main background
TypographyTokens.Display.large      // 48pt hero text
TypographyTokens.Body.medium        // 16pt body (base)
SpacingScale.lg                     // 16pt (most common)
ShadowTokens.card                   // Card elevation
AnimationTokens.micro               // Button feedback timing
```

Themes are applied via:
```swift
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            DSApp {
                ContentView()
            }
        }
    }
}
```

## Success Criteria

- `tuist generate && tuist build` succeeds without manual Xcode configuration
- MVI architecture with Factory DI in place for all features
- Design system with tokens, theming, and custom typography applied
- Lottie + Pow animations integrated into design system
- StoreKit 2 subscriptions configured and testable
- `/axiom:audit` passes with no critical findings
