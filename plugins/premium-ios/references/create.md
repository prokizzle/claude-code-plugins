# iOS Create

> **Design system:** the anti-AI-slop rulebook, token taxonomy and visual-strategy system are
> platform-neutral and live in `premium-core/references/design/` — read `principles.md` before writing UI, `tokens.md` for the
> token contract, `strategies.md` to pick a visual direction, and `premium-core/references/design/adapters/native.md` for how each
> maps to this platform.


Create new design system elements, assets, and premium UI components. Detection-first: only creates what's missing.

## Step 0: Detect Visual Complexity

Check the `rendering-complexity` detection area result:

- If **✓ graphics-rich** or user explicitly requests custom graphics:
  → Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (graphics mode) first to establish rendering layer choices and asset pipeline
  → Then continue with the standard create flow below for remaining stock components

- If **⚠ mixed**: Ask the user whether they want the graphics-rich workflow for custom portions
- If **✗ stock**: Proceed with standard create flow (design tokens, component library, OmniLottie)

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. This file provides target audience, personas, competitive landscape, brand voice, and proof points used throughout creation.

The context file informs:
- **Theme selection** → brand personality, competitive differentiation
- **Paywall copy** → objection handling, value propositions, social proof
- **Onboarding flow** → persona pain points, aha moments
- **Icon/illustration tone** → brand voice, category conventions

Do not proceed without this file.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `✗ missing` in creative/generative domains.

Present what needs creation:
```
Creative elements to build:

  design-system: ✗ No custom theme — need palette + tokens + components
  animations:    ✗ No premium animations
  typography:    ✗ No custom fonts
  icons:         ✗ No custom icon set (SF Symbols only)
  monetization:  ✗ No paywall view (StoreKit configured by init)

Create all? Or pick areas: [design, animations, typography, icons, paywall]
```

## Core Rule: Native Dignity

Premium iOS output should feel like the best version of a native app, not a web landing page ported into SwiftUI.

Before creating custom shells, cards, or effects, decide:
- what should remain native because it is already excellent
- where brand expression actually changes comprehension or trust
- which visual tropes would make the app look like a generic AI-built native app

## Step 2: Visual Strategy Selection

Use thinking-graph to select the visual strategy before creating any components.

### 2.1 Invoke Thinking-Graph

Record a `decision` node using the `think` tool with:
- **Input:** product-marketing-context (app category, audience, content type, competitive landscape)
- **Reasoning:** Match against strategy criteria from `references/visual-strategies.md`
- **Output:** `"Visual strategy: [editorial|spatial|cinematic] — [reasoning]. Native by default on: [...]. Custom expression reserved for: [...]"`

### 2.2 Configure Strategy

Add `VisualStrategy` enum and `StrategyTokens` from `references/visual-strategies.md` to the design system.
Add `.strategy` property to `ThemeManager`.
Inject `StrategyTokens` via environment in `ThemeProvider`.

### 2.3 Record Decision

Use `learn` tool to persist the strategy decision to the Obsidian vault:
- Type: `decision`
- Content: the strategy choice and reasoning
- This ensures future sessions know why this strategy was chosen

## Step 3: Design System Creation

If `design-tokens` or theme is missing:

### 2.1 Theme Selection

Use `npx skills use obra/superpowers@brainstorming` + thinking-graph to choose direction:
- Which preset fits? (ocean / forest / sunset / lavender / custom)
- Light + dark mode palette
- Brand personality → color/typography mood

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-hig` for Apple HIG guidance on:
- Semantic color usage (label, secondaryLabel, systemBackground)
- Material and vibrancy choices
- Dark mode contrast requirements
- Platform color conventions

**Research integration:** If `.premium/research/design-inspiration.json` exists:
- "Competitors use: {palette descriptions}"
- "Category trends: {relevant design patterns}"
- Suggest palette that differentiates while fitting the category

### 2.2 Apply Design Tokens

From `references/native-design-tokens.md`:
- Update `ColorTokens.swift` with chosen palette (light + dark)
- Update `TypographyTokens.swift` with chosen type scale
- Verify `SpacingTokens.swift` and `ShadowTokens.swift` are appropriate

### 2.3 Build Components

From `references/native-components.md`:
- `PremiumButton` — primary, secondary, destructive variants
- `PremiumCard` — elevated, outlined variants
- `PremiumTextField` — with floating label, validation states
- `ToastManager` — success, error, info notifications
- Apply design tokens to all components

Prefer native `Button`, `Toggle`, `Picker`, `TabView`, `.searchable`, `.sheet`, and grouped settings layouts unless a custom surface meaningfully improves the experience.

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-layout` to ensure components are adaptive:
- Support all device sizes (iPhone SE through Pro Max)
- Dynamic Type scaling built in from the start
- Safe area and Dynamic Island accommodation

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` to build accessible components:
- VoiceOver labels and traits on all interactive elements
- Minimum 44pt touch targets
- `accessibilityAddTraits` for semantic meaning
- `accessibilityHint` for non-obvious interactions

## Step 4: Animation Creation

If `animations` is missing:

Use thinking-graph to plan integration points per `references/native-animations.md`.

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-animation-ref` for animation API patterns — spring parameters, phase animators, keyframe animators, custom timing curves.

### Complex animations:
- **Onboarding:** subtle emphasis, paced transitions, optional ambient animation only when it supports the story
- **Loading states:** `PremiumSkeleton` shimmer, `LoadingDots`
- **Success/error:** `SuccessCheckmark` with trim animation
- **Celebration:** `ConfettiEffect` only for rare, earned moments

### Micro-interactions:
- Button feedback: choose one restrained pattern such as `.riseEffect(trigger:)`
- Card interactions: subtle press/focus feedback only on interactive cards
- Tab switching: `.irisTransition()`
- Delete: `.shakeEffect(trigger:)`
- Purchase success: subtle confirmation first; celebratory effects only when justified

### Haptic pairing:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-haptics` for Core Haptics patterns:
- Button press → `.impact(.light)` or `.impact(.medium)`
- Success → `.notification(.success)`
- Error → `.notification(.error)`
- Destructive action → `.notification(.warning)`
- Celebration → custom `CHHapticPattern` with ramp

### Navigation transitions:
- Hero: `matchedGeometryEffect`
- Page: `.slideFromRight`, `.slideFromBottom`, `.scaleUp`
- Dismiss: `.swipeToDismiss()`

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-gestures` for gesture-driven animations — drag-to-dismiss, swipe actions, long-press menus with haptic feedback.

### Reduced-motion alternatives:
All animations must check `accessibilityReduceMotion` and provide a subtle fallback (fade or instant transition).

### OmniLottie Build-Time Generation

After creating native Canvas animations, generate polished Lottie animations via Lambda.ai:

1. Thinking-graph determines which screens truly need OmniLottie (usually onboarding, one or two empty states, or a rare celebration)
2. Generate prompts using strategy-specific templates from `references/omnilottie.md`
3. Call Lambda.ai API, save to `Resources/Animations/`
4. Generate `LottieManifest.swift`
5. Add `lottie-ios` SPM dependency if not already present

For on-demand runtime animations, implement `LottieService` actor from `references/omnilottie.md`.

## Step 5: Typography Creation

If `typography` is missing:

1. Use `npx skills use feeling-mindful/feeling-mindful-plugins@google-font-downloader` to download fonts
2. Convert woff2 → ttf if needed (`fonttools` from setup.sh)
3. Add font files to project resources
4. Register in `UIAppFonts` (Tuist Info.plist)
5. Map to typography tokens via `WhiteLabelConfig.fontFamily`
6. Update `TypographyTokens.swift` with custom font family

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` for Dynamic Type compliance:
- All text styles must support Dynamic Type scaling
- Use `@ScaledMetric` for spacing that scales with text
- Test at all accessibility sizes (xSmall through AX5)
- Ensure no text truncation at largest sizes

**Research integration:** If design-inspiration research exists, suggest fonts that match competitor quality level and category tone.

## Step 6: Icon + Illustration Creation

If `icons` is missing:

### 5.1 Custom Icon Set

Use Bedrock Image MCP to generate complete set. See `references/bedrock-assets.md`:
- **Tab bar icons** — NEVER use SF Symbols for these
- **Feature section icons** — match design system style
- **Settings menu icons** — consistent with set
- Generate ALL in one batch for visual consistency
- Only keep SF Symbols for system actions (back, share, search)

### 5.2 SF Symbol Configuration

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-sf-symbols` for remaining SF Symbols:
- Choose rendering mode per symbol (monochrome, hierarchical, palette, multicolor)
- Apply symbol effects where appropriate (`.symbolEffect(.bounce)`, `.symbolEffect(.pulse)`)
- Set variable value for progress indicators
- Ensure accessibility labels on all symbol images

### 5.3 Illustrations

Use thinking-graph to plan illustration needs:
- Onboarding screens
- Empty states
- Section headers
- Error states

Include theme color palette in all Bedrock Image prompts.
Cache with Nuke, display with `LazyImage`.

**No emojis.** Never use emojis anywhere in the UI.

## Step 7: Paywall Creation

If paywall view is missing (but StoreKit is configured by `init`):

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-in-app-purchases` for StoreKit 2 implementation patterns:
- Testing-first workflow with `.storekit` configuration
- `StoreManager` with proper `Transaction.updates` listener
- `Product.products(for:)` loading with error handling
- `Transaction.currentEntitlements` for entitlement checking
- `AppStore.sync()` for restore purchases

Reference `npx skills use CharlesWiltgen/Axiom@axiom-storekit-ref` for complete API coverage.

### Paywall CRO

Invoke `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` for conversion-optimized paywall design:
- Value-before-ask principle — show benefits before price
- Trigger point strategy (feature gates, usage limits, trial expiration)
- Objection handling from product-marketing-context (address top 3 objections inline)
- Social proof from proof points (review count, "X people upgraded this week")

Invoke `npx skills use coreyhaines31/marketingskills@pricing-strategy` for tier structure:
- Good-Better-Best framework with 3 tiers
- Anchor pricing to competitor research data
- Highlight recommended tier with visual emphasis
- Introductory offer / free trial strategy

Build paywall UI using:
- `PremiumCard` for plan options with emphasis coming from typography, spacing, and comparison clarity first
- `SuccessCheckmark` or similarly restrained confirmation for premium indicators
- Celebration effects only if they fit the product tone and do not cheapen the purchase moment
- Design tokens for consistent styling
- Feature comparison list from product-marketing-context differentiation points
- CTA copy using customer language from context file

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` for paywall accessibility:
- VoiceOver must read pricing clearly
- Plan comparison table must be navigable
- Purchase button states (loading, disabled, error) announced

### Churn Prevention

Invoke `npx skills use coreyhaines31/marketingskills@churn-prevention` to build cancel flow alongside paywall:
- Cancellation survey (why are you leaving?)
- Save offers (discount, pause, downgrade)
- Win-back timing strategy

### Onboarding Flow

Invoke `npx skills use coreyhaines31/marketingskills@onboarding-cro` for first-run experience:
- Map aha moments from product-marketing-context personas
- Progressive disclosure — don't ask for everything upfront
- Permission priming screens (notifications, tracking) with benefit framing
- Empty state design that guides to first value
- Progress indicators for multi-step onboarding

Use design system components + restrained motion for onboarding. Prefer clear sequencing, progress, and good copy over decorative particles.

**Research integration:** If competitor pricing research exists, suggest default pricing anchored to market data.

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
Criteria from `references/visual-strategies.md`: number of sections, content type, competitive needs, theme compatibility.

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-nav` for navigation architecture:
- `NavigationStack` vs `NavigationSplitView` decision
- Deep link handling via `NavigationPath`
- Tab bar configuration with custom icons from Step 6

Reference `references/native-chrome-theming.md` for toolbar and tab bar theming with design tokens.

### iOS 26 Liquid Glass Chrome

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` for Liquid Glass adoption:
- Toolbar morphing: per-view `.toolbar {}` inside NavigationStack with matched `toolbar(id:)` for stable items
- `ToolbarSpacer(.flexible)` to push items apart
- `ToolbarItemGroup` for visually grouped items sharing glass background
- `DefaultToolbarItem(kind: .search)` to position search in bottom bar
- `.searchToolbarBehavior(.minimize)` for compact search
- `Button(role: .close)` and `Button(role: .confirm)` for system-styled actions
- `.safeAreaBar(edge: .bottom)` with `.scrollEdgeEffectStyle(.soft)` for sticky action bars
- `.glassEffect()` only on a small number of custom floating views where it improves hierarchy
- `GlassEffectContainer` when multiple glass elements are nearby and truly need to read as one cluster

### iPad Support

- Support resizable windows (no `UIRequiresFullscreen`)
- `.commands { }` for iPad menu bar
- `NavigationSplitView` for sidebar navigation on iPad

## Step 9: App Intents & Discoverability

If `platform-integration` is ✗ missing:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-app-intents-ref` for App Intents implementation.
Invoke `npx skills use CharlesWiltgen/Axiom@axiom-app-discoverability` for the 6-step discoverability strategy.

### 8.1 App Intents

Create intents for key user actions:
- Each major feature gets an `AppIntent` with `@Parameter` inputs
- `perform()` returns `.result(value:)` or opens the app
- Use `@Dependency` for injecting services

### 8.2 App Shortcuts

Create `AppShortcutsProvider`:
- Define `appShortcuts` with suggested phrases
- Cover top 3-5 user flows
- Include parameter summaries

### 8.3 Spotlight Integration

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-core-spotlight-ref`:
- Index key content with `CSSearchableItem`
- `NSUserActivity` for recents and handoff
- `attributeSet` with title, description, thumbnail

## Step 10: Widgets & Live Activities

If app would benefit from glanceable information:

Invoke `npx skills use CharlesWiltgen/Axiom@axiom-extensions-widgets` for widget architecture.

### 9.1 Widget Target

- Create widget extension target in Tuist config
- Implement `TimelineProvider` with appropriate refresh strategy
- Share data with main app via App Group
- Support multiple widget families (small, medium, large)

### 9.2 Live Activities (if applicable)

- Define `ActivityAttributes` for real-time state
- Design Lock Screen and Dynamic Island presentations
- Handle start, update, and end lifecycle

## Step 11: Sentry Instrumentation

All new code should be instrumented with Sentry from the start. Don't add observability as an afterthought.

### 10.1 Performance Tracing

Invoke `npx skills use getsentry/sentry-for-ai@sentry-setup-tracing`. Add spans to:
- **Paywall flow:** measure time from paywall view → purchase complete
- **Onboarding flow:** measure time from first screen → activation
- **StoreKit operations:** wrap `Product.products(for:)` and purchase calls
- **Network requests:** auto-instrumented by Sentry iOS SDK if enabled

### 10.2 Structured Logging

Invoke `npx skills use getsentry/sentry-for-ai@sentry-setup-logging`. Add breadcrumbs to:
- Navigation events (screen transitions)
- User actions (button taps, purchases, settings changes)
- Entitlement checks (granted/denied)
- Deep link handling

### 10.3 Custom Metrics

Invoke `npx skills use getsentry/sentry-for-ai@sentry-setup-metrics`. Track:
- `paywall.view_count` — counter
- `paywall.conversion_rate` — gauge
- `onboarding.completion_step` — distribution
- `purchase.latency` — distribution
- `app.launch_time` — distribution (Time to Full Display)

### 10.4 Error Boundaries

Ensure every new feature has proper error handling with Sentry capture:
- `SentrySDK.capture(error:)` for recoverable errors
- `SentrySDK.capture(message:)` for unexpected states
- Never use `try?` without logging — always `do { try } catch { SentrySDK.capture(error: error) }`

## Step 12: AWS Asset Generation

Ensure Bedrock Image MCP is configured per `references/aws-setup.md`.
Ensure IAM MCP is available for team access management.

Use Bedrock Image MCP to generate all visual assets in Steps 5 (icons, illustrations) with the design system color palette baked into every prompt.

If AWS credentials are not configured, guide user through `references/aws-setup.md`.

## Step 13: Verify

Build verification:
1. Run `tuist build` (or Xcode MCP `BuildProject`) to ensure all new code compiles
2. If Xcode MCP available, use `RenderPreview` to verify key screens visually
3. Run Axiom agents in parallel for quality validation of new code:
   - `axiom:accessibility-auditor` — verify all new UI is accessible
   - `axiom:swiftui-layout-auditor` — verify layouts adapt correctly
   - `axiom:swiftui-performance-analyzer` — catch expensive patterns early
   - `axiom:liquid-glass-auditor` — verify Liquid Glass adoption
4. Report what was created and any issues found
