# Android Refactor

Detect and fix code-level issues. Detection-first: only refactors what needs work.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work`.

Also load the universal anti-AI detection rules at `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run these alongside platform-specific checks. If external signal sources are available (vibe-check-mcp, Factory Droids), query them in parallel — see `premium-core/references/shared/vibe-check-integration.md` and `premium-core/references/shared/factory-integration.md`.

Present findings with specifics:
```
Refactoring opportunities:

  architecture:  ⚠ MVVM detected in 4 screens, Orbit MVI recommended
    - HomeScreen uses MutableStateFlow in HomeViewModel
    - SettingsScreen uses LiveData in SettingsViewModel
    - ProfileScreen has business logic in composable
    - SessionScreen uses MutableStateFlow

  design-tokens: ⚠ 12 hardcoded colors found
    - HomeScreen.kt:23  Color(0xFF4A90D9)
    - CardItem.kt:8     Color.Blue.copy(alpha = 0.3f)
    - ...

  icons:         ⚠ 8 Material Icons used for primary navigation
    - BottomNav: Icons.Default.Home, Icons.Default.Settings, Icons.Default.Person
    - Feature headers: Icons.Default.Star, Icons.Default.Favorite

  copy:          ⚠ 6 AI-isms detected
    (delegate to premium-humanize)

Refactor all? Or pick areas: [architecture, design-tokens, icons, copy]
```

## Step 2: Architecture Refactor

If `architecture` is ⚠:

### 2.1 Evaluate Current State

Use thinking-graph MCP to plan the migration:
- How many screens/features need migration?
- What's the current DI approach (Koin, manual, none)?
- Are there shared services that need extraction?

### 2.2 Set Up Hilt DI

If Hilt not yet configured:
- Add `@HiltAndroidApp` to Application class
- Add `@AndroidEntryPoint` to Activity
- Create `@Module` classes for dependency provision
- Register existing services with `@Inject` and `@Singleton`

### 2.3 Migrate Each Feature to Orbit MVI

For each feature, create the 4-file structure per `references/mvi-orbit-pattern.md`:

```
feature/
├── FeatureState.kt        # Data class — immutable UI state
├── FeatureSideEffect.kt   # Sealed interface — one-shot events
├── FeatureViewModel.kt    # ContainerHost with @HiltViewModel + @Inject
└── FeatureScreen.kt       # Composable — collectAsState, collectSideEffect
```

Migration per screen:
1. Extract state from ViewModel → `State.kt` (immutable `data class`)
2. Extract side effects → `SideEffect.kt` (sealed interface for one-shot events)
3. Migrate ViewModel to `ContainerHost<State, SideEffect>` with `intent { }` blocks
4. Simplify composable to pure rendering with `collectAsState()` and `collectSideEffect()`

### 2.4 Research Integration

If `.premium/research/` exists, cite industry patterns:
"MVI is the standard architecture pattern for {category} Android apps. {N}/{total} competitors use a unidirectional data flow pattern."

## Step 3: Design Token Refactor

If `design-tokens` is ⚠:

1. Find all hardcoded colors: `grep -r "Color(0x\|Color\.\(Blue\|Red\|Green\)" --include="*.kt"`
2. Map each to the nearest token from `references/premium-material3-theme.md`
3. Replace inline: `Color(0xFF4A90D9)` → `MaterialTheme.colorScheme.primary`
4. Find default Material colors: `grep -r "Color\.Unspecified\|Color\.Black\|Color\.White" --include="*.kt"`
5. Map to semantic tokens
6. Verify: `PremiumTheme` wraps app root

## Step 4: Icon Refactor

If `icons` is ⚠:

1. Identify Material Icons used for non-system-action purposes
2. List what needs custom replacement (bottom nav, feature headers, settings)
3. **Do not generate icons here** — queue them for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode)
4. Report: "Found {N} icons needing custom replacement. Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode) to generate via Bedrock Image MCP."

## Step 5: Animation Refactor

If `animations` is ⚠:

1. Find stock indicators: `grep -r "CircularProgressIndicator\|LinearProgressIndicator" --include="*.kt"`
2. Replace default animation specs with premium spring curves from `references/compose-animations.md`
3. Add micro-interactions to interactive elements (buttons, cards, toggles)
4. **Complex animations** (onboarding, empty states) — queue for `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode)

## Step 6: Copy Refactor

If `copy` is ⚠:

Invoke `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) for comprehensive anti-AI quality pass. Falls back to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) if reasoning makeover unavailable. Do not duplicate humanizer logic here.

## Step 7: Verify

Run `./gradlew build` to ensure refactored code compiles. Report what was changed.
