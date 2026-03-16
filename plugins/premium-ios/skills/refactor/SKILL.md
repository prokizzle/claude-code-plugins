---
name: refactor
description: Use when detecting and fixing issues in an existing iOS project — architecture migration (MVVM to MVI), design token inconsistencies, stock icon replacement, animation upgrades, copy cleanup. Triggers on 'refactor iOS app', 'migrate to MVI', 'fix design tokens', 'replace SF Symbols', 'upgrade architecture'
---

# iOS Refactor

Detect and fix code-level issues. Detection-first: only refactors what needs work.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Present findings with specifics:
```
Refactoring opportunities:

  architecture:  ⚠ MVVM detected in 4 screens, MVI recommended
    - HomeView uses @StateObject HomeViewModel
    - SettingsView uses @ObservableObject
    - ProfileView has logic in view body
    - SessionView uses @StateObject

  design-tokens: ⚠ 12 hardcoded colors found
    - HomeView.swift:23  Color(hex: "#4A90D9")
    - CardView.swift:8   Color.blue.opacity(0.3)
    - ...

  icons:         ⚠ 8 SF Symbols used for primary navigation
    - TabBar: house.fill, gear, person.fill, chart.bar
    - Feature headers: star.fill, heart.fill, moon.fill, sun.max.fill

  copy:          ⚠ 6 AI-isms detected
    (delegate to premium-core:humanize)

Refactor all? Or pick areas: [architecture, design-tokens, icons, copy]
```

## Step 2: Architecture Refactor

If `architecture` is ⚠:

### 2.1 Evaluate Current State

Use sequential-thinking MCP to plan the migration:
- How many screens/features need migration?
- What's the current DI approach?
- Are there shared services that need extraction?

### 2.2 Set Up Factory DI

If Factory not yet configured:
- Add Factory to SPM deps
- Create `Container+Extensions.swift` for dependency registration
- Register existing services

### 2.3 Migrate Each Feature to MVI

For each feature, create the 4-file structure per `references/mvi-pattern.md`:

```
Feature/
├── FeatureModel.swift      # @Observable state (migrate from ViewModel)
├── FeatureIntent.swift     # Actions + @Injected services
├── FeatureView.swift       # Pure SwiftUI (remove logic from view)
└── FeatureContainer.swift  # Wiring
```

Migration per screen:
1. Extract state from ViewModel → `Model.swift` (`@Observable`)
2. Extract actions/business logic → `Intent.swift` (with `@Injected` services)
3. Simplify View to pure rendering
4. Create Container to wire Model + Intent + View

### 2.4 Research Integration

If `.premium/research/` exists, cite industry patterns:
"MVI is the standard architecture pattern for {category} iOS apps. {N}/{total} competitors use a unidirectional data flow pattern."

## Step 3: Design Token Refactor

If `design-tokens` is ⚠:

1. Find all hardcoded colors: `grep -r "Color(\|#[0-9a-fA-F]" --include="*.swift"`
2. Map each to the nearest token from `references/native-design-tokens.md`
3. Replace inline: `Color(hex: "#4A90D9")` → `colors.primary`
4. Find system colors: `grep -r "Color\.blue\|\.primary\|\.secondary" --include="*.swift"`
5. Map to semantic tokens
6. Verify: `ThemeProvider` wraps app root

## Step 4: Icon Refactor

If `icons` is ⚠:

1. Identify SF Symbols used for non-system-action purposes
2. List what needs custom replacement (tab bar, feature headers, settings)
3. **Do not generate icons here** — queue them for `/premium-ios:create`
4. Report: "Found {N} icons needing custom replacement. Run `/premium-ios:create` to generate via nova-canvas."

## Step 5: Animation Refactor

If `animations` is ⚠:

1. Find stock animations: `grep -r ".animation(.default)\|.animation(.easeInOut)" --include="*.swift"`
2. Replace with premium spring curves from `references/native-animations.md`
3. Add micro-interactions to interactive elements (buttons, cards, toggles)
4. **Complex animations** (onboarding, empty states) — queue for `/premium-ios:create`

## Step 6: Copy Refactor

If `copy` is ⚠:

Delegate to `premium-core:humanize`. Do not duplicate humanizer logic here.

## Step 7: Verify

Run `tuist build` to ensure refactored code compiles. Report what was changed.
