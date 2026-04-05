# Orchestrator Gap Fill — Design Spec

> **Date:** 2026-04-05
> **Scope:** 8 sub-projects filling gaps across all orchestrator plugins
> **Plugins affected:** premium-ios, premium-android, premium-web, premium-watch, premium-core, ios-to-android-port

## Summary

Systematic gap analysis of all 6 orchestrator plugins revealed 8 categories of gaps: stale cross-plugin references, missing Android detection areas and references, missing React Router v7 references, incomplete port pattern-mapping, outdated premium-core menu/full-stack text, a design-patterns-only premium-watch with no orchestrator, no cross-platform observability/testing orchestration, and no graphics-rich app support in the iOS/Android create workflows. This spec covers all 8.

## Dependency Graph

```
A (fix stale refs) ──────────────────────────────┐
E (premium-core menu + full-stack) ──────────────┤
D (port pattern-mapping) ────────────────────────┤── independent
B (Android detection + refs) ────────────────────┤
C (React Router 13 refs) ────────────────────────┘

G (premium-core observability + testing) ─── after B/C (needs platform patterns)
F (premium-watch full orchestrator) ─────── after A (stale refs fixed)
H (graphics-rich app support) ──────────── independent (iOS + Android create phases)
```

A through E and H can be parallelized. F and G come last.

---

## Sub-project A: Fix Stale Cross-Plugin References

**Files:** 4 files, 8 occurrences

| File | Line(s) | Old | New |
|---|---|---|---|
| `premium-ios/references/full.md` | 121 | `/premium-growth` | `/premium-core growth` |
| `premium-ios/references/full.md` | 127 | `/premium-humanize` | `/premium-core humanize` |
| `premium-ios/references/audit.md` | 168, 271, 317 | `/premium-humanize` | `/premium-core humanize` |
| `premium-android/references/full.md` | 106 | `/premium-growth` | `/premium-core growth` |
| `premium-android/references/full.md` | 112 | `/premium-humanize` | `/premium-core humanize` |
| `premium-android/references/audit.md` | 111, 126 | `/premium-humanize` | `/premium-core humanize` |

**Acceptance:** All references resolve to actual premium-core sub-commands.

---

## Sub-project B: Expand Android Detection-Rules + Missing References

### B1: Five new detection areas

Added to `premium-android/references/detection-rules.md`:

| Area | ✗ missing | ⚠ needs-work | ✓ done |
|---|---|---|---|
| `project-config` | No CLAUDE.md | Missing build commands or architecture docs | Complete CLAUDE.md with build/arch |
| `components` | No shared Compose components | Some components but no organized library | Organized component library |
| `platform-integration` | No App Shortcuts, widgets, or deep links | Partial (e.g. deep links only) | All three present |
| `observability` | No Sentry/analytics/crash reporting | Partial setup | Full stack configured |
| `notifications` | No FCM, no channels, no permission flow | Partial | Fully wired |

Total detection areas: 9 → **14** (matches iOS).

### B2: Update full.md status matrix

The status matrix in `premium-android/references/full.md` grows from 9 to 14 areas to display all detection results.

### B3: Four new reference files

| File | Source | Adaptation |
|---|---|---|
| `references/aws-setup.md` | Copy from `premium-ios/references/aws-setup.md` | Platform-agnostic — same AWS Bedrock + IAM content |
| `references/ui-kit.md` | Adapted from `premium-ios/references/ui-kit.md` | Compose component library: Material 3 buttons, cards, inputs, lists, dialogs, bottom sheets, using M3 tokens |
| `references/chrome-theming.md` | Adapted from `premium-ios/references/chrome-theming.md` | Material 3 TopAppBar, BottomNavigationBar, NavigationRail, SystemBarStyle, edge-to-edge, dynamic color |
| `references/visual-strategies.md` | Adapted from `premium-ios/references/visual-strategies.md` | Material 3 visual strategy: dynamic color vs custom palette, motion emphasis, shape system, elevation |

### B4: Two new sub-commands

Added to `premium-android/skills/premium-android/SKILL.md` router:

| Command | Reference | Purpose |
|---|---|---|
| `ui-kit` | `references/ui-kit.md` | Compose component library |
| `chrome` | `references/chrome-theming.md` | TopAppBar, BottomNav, NavigationRail, SystemBars theming |

Interactive menu: 8 → **10 items**.

**Acceptance:** `premium-android audit` scans 14 areas. `ui-kit` and `chrome` sub-commands load their references and produce actionable output.

---

## Sub-project C: React Router v7 Full Reference Set

**13 new files** in `plugins/premium-web/references/react-router/`:

| File | Adapted from | Key RR7 adaptations |
|---|---|---|
| `detection-rules.md` | `nextjs/detection-rules.md` | Detect `react-router.config.ts`, Vite config, TanStack Query, loader/action patterns |
| `premium-design-system.md` | `nextjs/premium-design-system.md` | Same DaisyUI 5 + Tailwind UI tokens, no RSC, Vite HMR |
| `billing-abstraction.md` | `nextjs/billing-abstraction.md` | Stripe webhooks via RR7 action handlers |
| `email-marketing.md` | `nextjs/email-marketing.md` | Resend + React Email triggered from RR7 actions |
| `realtime-push.md` | `nextjs/realtime-push.md` | SSE/WebSocket via loader streaming, TanStack Query invalidation |
| `service-layer-pattern.md` | `nextjs/service-layer-pattern.md` | Service layer called from loaders/actions |
| `cms-content-link.md` | `nextjs/cms-content-link.md` | Sanity fetched in loaders, cookie-based draft preview |
| `drizzle-schema.md` | `nextjs/drizzle-schema.md` | Same Drizzle + Neon, accessed from loader context |
| `nova-assets.md` | `nextjs/nova-assets.md` | Same Bedrock generation, stored in `/public` |
| `observability-stack.md` | `nextjs/observability-stack.md` | Sentry RR7 ErrorBoundary, PostHog via loader context |
| `scaling-cost-matrix.md` | `nextjs/scaling-cost-matrix.md` | Vite build costs, Vercel Functions, TanStack prefetch |
| `architecture-decisions.md` | `nextjs/architecture-decisions.md` | Loader vs action split, TanStack cache vs route cache, SSR strategy |
| `turborepo-config.md` | `nextjs/turborepo-config.md` | Vite-based package in Turborepo, shared packages |

**Principle:** Each file is standalone content written for RR7 developers, not "Next.js with names changed."

**Acceptance:** `/premium-web react-router full` can run the complete detect → init → configure → create → refactor → audit chain using detection-rules, and all specialized references are available when invoked.

---

## Sub-project D: Expand ios-to-android-port Pattern Mapping

**Six new sections** added to `plugins/ios-to-android-port/references/pattern-mapping.md`:

### Accessibility

| iOS | Android | Adaptation |
|---|---|---|
| VoiceOver + `accessibilityLabel` | TalkBack + `contentDescription` / `semantics {}` | Compose uses `Modifier.semantics {}` block |
| Dynamic Type (UIFont.TextStyle) | `sp` units + system font scale | Android scales automatically with `sp` |
| `accessibilityAction` | `Modifier.clickable` + custom semantics actions | Compose merges descendant semantics by default |
| `.accessibilityElement(children: .combine)` | `Modifier.semantics(mergeDescendants = true)` | Same concept, different API |

### Monetization

| iOS (StoreKit 2) | Android (Play Billing 7) | Adaptation |
|---|---|---|
| `Product.products(for:)` | `BillingClient.queryProductDetailsAsync()` | Callback-based — wrap in coroutine |
| `product.purchase()` | `BillingClient.launchBillingFlow()` | Activity-scoped, not view-scoped |
| `Transaction.currentEntitlements` | `BillingClient.queryPurchasesAsync()` | Must verify with backend |
| `StoreKit.Configuration` | License testers | No local config file equivalent |

### Notifications

| iOS (APNs) | Android (FCM) | Adaptation |
|---|---|---|
| `UNUserNotificationCenter` | `NotificationManagerCompat` + channels | Android requires notification channels |
| `UNNotificationContent` | `NotificationCompat.Builder` | Builder pattern, not struct |
| Rich push (NSE) | `FirebaseMessagingService` | No extension model |
| `UNNotificationCategory` + actions | `NotificationCompat.Action` | Per-notification, not per-category |

### Deep Links

| iOS (Universal Links) | Android (App Links) | Adaptation |
|---|---|---|
| `apple-app-site-association` | `assetlinks.json` + `intent-filter` | Need both server file AND manifest |
| `NavigationPath` deep link | Navigation Compose deep link routes | Route strings with argument placeholders |
| `NSUserActivity` / Handoff | No direct equivalent | Use App Links + saved state restoration |

### Testing

| iOS | Android | Adaptation |
|---|---|---|
| Swift Testing (`@Test`, `#expect`) | JUnit 5 + Kotest | Kotest closest to Swift Testing DSL |
| XCUITest | Compose Testing (`ComposeTestRule`) | Node-based (semantics tree) |
| `@MainActor` test isolation | `@get:Rule ComposeContentTestRule` | Test rules, not actor isolation |
| Preview-based visual testing | Compose Preview Screenshot Testing | Similar concept, different tooling |

### Observability

| iOS | Android | Adaptation |
|---|---|---|
| Sentry iOS SDK | Sentry Android SDK | Same org/project, shared dashboard |
| MetricKit | Firebase Performance Monitoring | No MetricKit equivalent |
| OSLog / Logger | Timber | Standard Android logging facade |
| Instruments profiling | Android Studio Profiler | Different tool, same concepts |

### Shared Backend section

New section documenting:
- **Shared verbatim:** Firebase, Supabase, API endpoints, Sentry org
- **Need platform adapters:** Push notification registration (APNs token → FCM token), deep link routing
- **Platform-exclusive:** HealthKit → Health Connect, StoreKit → Play Billing, Keychain → EncryptedSharedPreferences

**Acceptance:** Port planner's Phase 3 (Map Features) has a complete mapping table for all feature categories.

---

## Sub-project E: Update Premium-Core Menu + Full-Stack Orchestrator

### E1: pr-fix-all menu description

In `premium-core/skills/premium-core/SKILL.md`:

- Router table: `Fix all PR review comments (CodeRabbit + Copilot + human)` → `Fix all PR issues — review comments, CI/deploy failures, and CodeQL alerts`
- Interactive menu item: same update

### E2: full-stack.md React Router option

In `premium-core/references/full-stack.md`:

- Option 1 prompt: `"Which web framework? 1. Next.js  2. Astro"` → `"Which web framework? 1. Next.js  2. React Router v7  3. Astro"`
- Add React Router path block parallel to Next.js and Astro paths
- Option 3 (Full stack) also updated to include React Router

**Acceptance:** `/premium-core full-stack` presents React Router as a web framework option.

---

## Sub-project F: Premium-Watch Full Orchestrator

### F1: Router skill replacement

`plugins/premium-watch/skills/premium-watch/SKILL.md` — replace flat design-patterns content with router:

| Command | Reference | Purpose |
|---|---|---|
| `full` | `references/full.md` | Complete orchestrator |
| `init` | `references/init.md` | Scaffold watchOS target, WatchConnectivity, extension |
| `configure` | `references/configure.md` | Signing, complication families, HealthKit entitlements |
| `create` | `references/create.md` | Watch design system, complications, glance layouts, haptics |
| `refactor` | `references/refactor.md` | MVI migration, battery optimization, background refresh |
| `audit` | `references/audit.md` | 14-area quality scan |
| `research` | `references/research.md` | watchOS market research |
| `design-patterns` | `references/design-patterns.md` | Category-specific watch UX patterns |

### F2: Detection rules — 14 areas

```
infra, project-config, architecture, design-tokens, typography,
complications, glanceability, haptics, connectivity, icons,
copy, monetization, security, notifications
```

### F3: Full orchestrator flow

```
Step 1:  Product Marketing Context
Step 2:  Research (/premium-watch research)
Step 3:  Full Detection (14 areas → status matrix)
Step 4:  Init — Gate: build succeeds
Step 5:  Configure — Gate: build succeeds
Step 6:  Refactor — Gate: user reviews, build succeeds
Step 7:  Create — Gate: user reviews design output
Step 8:  Growth (/premium-core growth) — skip if companion app handles
Step 9:  Humanize (/premium-core humanize)
Step 10: Audit — final 14-area report
```

Prerequisites: premium-ios (companion app), premium-core, marketing-skills plugins.

### F4: Nine reference files

| File | Content |
|---|---|
| `full.md` | Orchestrator flow above |
| `init.md` | Tuist watch target, WKApplication, WatchConnectivity, ExtensionDelegate |
| `configure.md` | Complication families, HealthKit, background refresh entitlements |
| `create.md` | Watch design tokens (40-49mm grids), SF Compact typography, complication templates, glance layouts. Loads design-patterns.md. |
| `refactor.md` | MVI for watch, battery-conscious patterns, background task budget |
| `audit.md` | 14-area checklist, watch-specific checks |
| `research.md` | Delegates to `/premium-core research` with watchOS prompts |
| `detection-rules.md` | 14 tri-state detection areas |
| `design-patterns.md` | Current SKILL.md content moved here (fitness, health, productivity, etc.) |

**Acceptance:** `/premium-watch full` runs the complete 10-step orchestrator. `/premium-watch design-patterns` still works for users who just want the UX reference.

---

## Sub-project G: Premium-Core Observability + Testing

### G1: `observability` sub-command — `references/observability.md`

1. Detect platforms (iOS/Android/Web)
2. Per-platform check: error tracking, analytics, crash reporting, performance, logging
3. Present unified ✗/⚠/✓ status matrix
4. Generate plan delegating to platform-specific skills
5. Recommend cross-platform dashboard setup (shared Sentry org, unified PostHog)

### G2: `testing` sub-command — `references/testing.md`

1. Detect platforms
2. Per-platform check: unit framework, UI framework, CI, coverage tool, threshold
3. Present unified status matrix
4. Generate plan delegating to platform-specific skills
5. Recommend unified GitHub Actions workflow with matrix strategy

### G3: Router update

Two new entries in `premium-core/skills/premium-core/SKILL.md`:

| Command | Reference | Purpose |
|---|---|---|
| `observability` | `references/observability.md` | Cross-platform monitoring setup |
| `testing` | `references/testing.md` | Cross-platform test infrastructure and CI |

Interactive menu: 6 → **8 items**. Sub-project E updates existing item text (pr-fix-all description) but adds no new commands.

**Acceptance:** `/premium-core observability` and `/premium-core testing` detect all platforms, present status, and delegate to appropriate skills.

---

## Sub-project H: Graphics-Rich App Support (iOS + Android)

Research into award-winning graphics-rich iOS apps (Feather, Denim, Play, Infinity Nikki) revealed a "custom core, system chrome" architecture pattern where apps keep system navigation (NavigationStack, TabView, Liquid Glass) but fill content areas with custom rendering (Canvas, Metal, SpriteKit, RealityKit). The current premium-ios and premium-android "create" phases only support the "stock premium" path (design tokens + component library + Lottie). This sub-project adds the "graphics-rich premium" path.

### H1: New `graphics` sub-command for premium-ios

Added to `premium-ios/skills/premium-ios/SKILL.md` router:

| Command | Reference | Purpose |
|---|---|---|
| `graphics` | `references/graphics.md` | Graphics-rich app creation: custom rendering, designer assets, illustration pipelines |

Interactive menu: 10 → **11 items** (after sub-project B adds ui-kit + chrome).

### H2: Seven new reference files for premium-ios

| File | Content |
|---|---|
| `references/graphics.md` | Router/orchestrator for graphics-rich app creation — detects app category, branches to appropriate rendering stack |
| `references/rendering-layers.md` | Decision tree: app category → rendering tech. SwiftUI Canvas for data viz/custom drawing, Metal shaders for pixel-level effects, SpriteKit for game-like UIs/particles, RealityKit for 3D. Includes the "custom core, system chrome" architecture pattern for blending custom rendering with NavigationStack/TabView/Liquid Glass. |
| `references/canvas-patterns.md` | SwiftUI Canvas reference: GraphicsContext API, rendersAsynchronously, gesture integration, interactive drawing, data visualization patterns. Includes DragGesture + Canvas pairing for sketching apps. |
| `references/metal-shaders.md` | Metal shader integration for SwiftUI: layerEffect/colorEffect/distortionEffect modifiers, ShaderLibrary, ripple effects, color treatments, procedural patterns. Performance profiling guidance. |
| `references/rive-integration.md` | Rive as interactive animation platform: state machines, data binding, Rive Editor workflow, comparison with Lottie (Rive for state-driven interaction, Lottie for designed sequences). SPM integration. |
| `references/asset-pipeline.md` | End-to-end designer asset workflow: Figma → multi-format export (SVG icons, PDF vectors, @1x/2x/3x PNG) → asset catalog optimization (atlas grouping, 80% size reduction) → On-Demand Resources for 500+ assets → Background Assets framework for proactive download → CDN hosting for frequently-updated content. |
| `references/illustration-workflow.md` | Managing illustration-heavy apps (Headspace/Calm/Duolingo model): asset organization by category/level, appearance mode variants (light/dark), delivery strategy (bundle vs ODR vs CDN), memory management for large asset sets, parallax layering for depth. |

### H3: Detection branch in create workflow

The existing `references/create.md` gets an added detection step at the top:

```
App Visual Complexity:
  stock-premium:   Standard SwiftUI components + design tokens + Lottie
  graphics-rich:   Custom rendering + designer assets + illustration pipeline

If graphics-rich detected (signals: custom Canvas views, Metal shaders, SpriteKit scenes,
100+ illustration assets, Rive files, designer-heavy Figma handoff):
  → Delegate to /premium-ios graphics before continuing with standard create flow
```

### H4: Android equivalent

Mirror the iOS structure for premium-android:

| File | Content |
|---|---|
| `references/graphics.md` | Android graphics-rich app orchestrator |
| `references/rendering-layers.md` | Compose Canvas, custom drawing, RenderEffect, AGSL shaders (Android equivalent of Metal), Compose animations vs Rive |
| `references/canvas-patterns.md` | Compose Canvas (DrawScope API), custom Modifier.drawBehind/drawWithContent, gesture + canvas pairing |
| `references/rive-integration.md` | Same Rive patterns adapted for Android — Rive Android SDK, Compose integration |
| `references/asset-pipeline.md` | Figma → Android asset pipeline: vector drawables (SVG→XML), density variants (mdpi through xxxhdpi), app bundles with density splits, Play Asset Delivery for large asset sets |
| `references/illustration-workflow.md` | Android illustration management: drawable resource organization, asset delivery, memory management with Coil, background prefetch |

Add `graphics` sub-command to Android router (menu grows from 10 → **11 items**).

### H5: New detection area

Add `rendering-complexity` detection area to both iOS and Android detection-rules:

| Area | ✗ stock | ⚠ mixed | ✓ graphics-rich |
|---|---|---|---|
| `rendering-complexity` | Only stock SwiftUI/Compose components | Some Canvas/custom drawing | Canvas, Metal/AGSL, SpriteKit, Rive, or 50+ designer assets |

iOS detection areas: 14 → **15**. Android detection areas: 14 → **15**.

**Acceptance:** `/premium-ios graphics` runs the full graphics-rich app workflow. `/premium-ios create` detects rendering complexity and branches to graphics sub-command when appropriate. Same for Android.

---

## Files Created/Modified Summary

| Sub-project | Files modified | Files created |
|---|---|---|
| A | 4 | 0 |
| B | 3 (detection-rules, full.md, router SKILL.md) | 4 references |
| C | 0 | 13 references |
| D | 1 (pattern-mapping.md) | 0 |
| E | 2 (SKILL.md, full-stack.md) | 0 |
| F | 1 (SKILL.md rewrite) | 9 references |
| G | 1 (SKILL.md router update) | 2 references |
| H | 4 (iOS/Android create.md, detection-rules, router SKILLs) | 13 references (7 iOS + 6 Android) |
| **Total** | **16 modified** | **41 created** |

## Version Bumps

Each affected plugin gets a patch or minor version bump in its `plugin.json`:

| Plugin | Bump | Reason |
|---|---|---|
| premium-ios | minor | Stale ref fixes + graphics-rich sub-command + 7 references + new detection area |
| premium-android | minor | New sub-commands + detection areas + graphics-rich sub-command + 6 references |
| premium-web | minor | 13 new React Router references |
| premium-watch | major | Complete restructure from flat to orchestrator |
| premium-core | minor | New sub-commands + menu updates |
| ios-to-android-port | patch | Reference content additions |
