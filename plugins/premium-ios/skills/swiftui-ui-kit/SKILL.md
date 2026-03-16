---
name: swiftui-ui-kit
description: Use when building SwiftUI UI components, adding screens, creating forms/lists/cards, scaffolding reusable views, or making an app look premium. Triggers on 'add a button', 'create a card', 'build a settings screen', 'premium components', 'UI kit', 'design system components', 'reusable views'
---

# SwiftUI UI Kit

Scaffolds production-ready, theme-aware SwiftUI components using native design tokens. All components read from `@Environment(\.colors)` and use the token system from `references/native-design-tokens.md`.

## Prerequisites

Before scaffolding components, ensure the app has the token + theme foundation:
1. **Design tokens** — `ColorTokens`, `Spacing`, `TypographyTokens`, `ShadowTokens`, `CornerRadius`, `AnimationTokens` from `references/native-design-tokens.md`
2. **Theme engine** — `ThemeManager`, `ThemeProvider`, `@Environment(\.colors)` from `references/native-theme-engine.md`
3. **Animations** — micro-interaction modifiers from `references/native-animations.md`

If missing, scaffold the foundation first using the patterns in those references.

## How to Use This Skill

When the user asks for a UI component or screen:

1. **Identify the component category** from the catalog below
2. **Read `references/native-ui-kit.md`** for the full implementation code
3. **Adapt to the app's context** — rename, adjust variants, wire to their data model
4. **Apply accessibility** — every component must support Dynamic Type, VoiceOver, and color contrast

## Component Catalog

### Foundation Layer (always scaffold first if missing)

| Component | Purpose | Reference Section |
|---|---|---|
| `ColorTokens` + `Spacing` + `CornerRadius` | Design token enums | `native-design-tokens.md` §1-5 |
| `TypographyTokens` + `TypographyModifier` | Type scale with Dynamic Type | `native-design-tokens.md` §3 |
| `ThemeProvider` + `ThemeManager` | Environment-based theming | `native-theme-engine.md` §1-4 |
| `HapticManager` | Haptic feedback integration | `native-animations.md` §4 |

### Interactive Components

| Component | Variants | When to Use |
|---|---|---|
| `PremiumButton` | primary, secondary, destructive, ghost | Any tappable action |
| `PremiumTextField` | idle, valid, error states | Form inputs |
| `PremiumToggle` | on/off with spring | Settings switches |
| `PremiumCheckbox` | checked/unchecked | Multi-select |
| `PremiumRadio` | selected group | Single-select |
| `PremiumSegmentedControl` | 2-5 segments | Filter/mode switching |
| `PremiumStepper` | increment/decrement | Numeric input |
| `PremiumSlider` | continuous/stepped | Range selection |
| `PremiumSearchBar` | idle, active, with suggestions | Searchable lists |

### Content Components

| Component | Variants | When to Use |
|---|---|---|
| `PremiumCard` | elevated, outlined, filled | Content containers |
| `PremiumListRow` | standard, subtitle, leading icon, trailing accessory | List items |
| `PremiumSectionHeader` | title, title+action, title+badge | Section labels |
| `PremiumBadge` | status, counter, label | Status indicators |
| `PremiumAvatar` | image, initials, online indicator | User representations |
| `PremiumStatCard` | value, trend, icon | Dashboard metrics |
| `PremiumEmptyState` | icon, title, message, CTA | Empty collections |
| `PremiumChip` | label, icon+label, dismissible | Tags/filters |

### Feedback Components

| Component | Variants | When to Use |
|---|---|---|
| `PremiumSkeleton` | line, card, avatar, custom | Loading placeholders |
| `PremiumToast` + `ToastManager` | success, error, warning, info | Transient messages |
| `PremiumProgressBar` | determinate with color coding | Task progress |
| `PremiumLoadingOverlay` | fullscreen with message | Blocking operations |
| `PremiumBanner` | info, warning, error, success | Persistent messages |

### Navigation Components

| Component | Variants | When to Use |
|---|---|---|
| `PremiumTabBar` | 3-5 tabs with animation | App-level navigation |
| `PremiumBottomSheet` | fixed, expandable | Secondary content |
| `PremiumActionSheet` | actions with icons | Contextual menus |
| `PremiumSettingsRow` | toggle, navigation, value display | Settings screens |

### Screen Patterns

| Pattern | Composition | When to Use |
|---|---|---|
| Settings Screen | `PremiumSettingsRow` + sections | App settings |
| Dashboard | `PremiumStatCard` + `PremiumCard` grid | Overview/home |
| Detail View | Hero + metadata + actions | Item detail |
| Form Screen | `PremiumTextField` + validation + submit | Data entry |
| List Screen | `PremiumSearchBar` + `PremiumListRow` + empty state | Browsable content |
| Onboarding | Paged with illustrations + CTA | First-run |

## Scaffolding Rules

### 1. Every component MUST read colors from environment
```swift
@Environment(\.colors) private var colors
```

### 2. Typography MUST support Dynamic Type
```swift
// For system fonts — use TypographyModifier
Text("Title").typography(.headingH2)

// For custom fonts — ALWAYS use relativeTo for Dynamic Type scaling
.font(.custom("Poppins-Bold", size: 28, relativeTo: .title))
```

### 3. Interactive components MUST include haptic feedback
```swift
Button(action: {
    HapticManager.impact(.light)
    // action
}) { /* label */ }
```

### 4. Animations MUST use token timing
```swift
.animation(AnimationTokens.springSmooth, value: isExpanded)
```

### 5. All components MUST be accessible
```swift
.accessibilityLabel("Delete item")
.accessibilityHint("Double tap to remove this item from your list")
.accessibilityAddTraits(.isButton)
```

### 6. Layout MUST use spacing tokens
```swift
.padding(Spacing.lg)          // not .padding(16)
.padding(.horizontal, Spacing.md)  // not .padding(.horizontal, 12)
```

### 7. Shapes MUST use corner radius tokens
```swift
.clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg))  // not cornerRadius: 12
```

## Customization Points

When scaffolding for a specific app, adapt these:

1. **Color palette** — Swap `ColorTokens.light/dark` hex values or use themed presets (ocean, forest, sunset, lavender)
2. **Typography** — Replace system fonts with custom fonts via `TypographyModifier(style:customFont:)`
3. **Corner radius scale** — Adjust `CornerRadius` enum for rounder or sharper aesthetic
4. **Animation feel** — Tune `AnimationTokens` spring response/damping for bouncy vs. smooth
5. **Haptic intensity** — Adjust `HapticManager` feedback styles per interaction type
6. **Component variants** — Add app-specific variants to any component enum (e.g., `PremiumButton.Variant.premium`)

## Anti-Patterns (Never Do)

- Raw color values: `Color.blue`, `Color(hex: "...")` in views — use `colors.primary`
- Raw spacing: `.padding(16)` — use `Spacing.lg`
- Fixed font sizes without Dynamic Type: `.font(.system(size: 16))` — use `.typography(.bodyMedium)`
- Missing accessibility labels on interactive elements
- Animations without `AnimationTokens` timing
- Components that don't read `@Environment(\.colors)`
