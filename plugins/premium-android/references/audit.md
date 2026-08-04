# Android Audit

Platform-specific quality audit for Android projects. Combines detection-based assessment with lint tooling and cross-platform checks.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit architecture` → Orbit MVI pattern compliance only
- `audit design` → design token consistency only
- `audit build` → Gradle build verification only
- `audit monetization` → Play Billing configuration only
- `audit` (no arg) → run everything

## Step 2: Run Detection

Scan all areas using `references/detection-rules.md`. This gives the baseline ✗/⚠/✓ status for every area.

### Load Shared Anti-AI Rules
Before running platform-specific detection, load `premium-core/references/shared/anti-ai-detection-rules.md` (categories 1-11). Run universal detection commands alongside Android-specific checks.

## Step 3: Android-Specific Deep Checks

Beyond detection signals, run deeper Android-specific audits:

### Architecture Audit
- Count features with full Orbit MVI 4-file pattern vs partial
- Check for business logic leaks in composable functions
- Verify Hilt DI wiring consistency (`@HiltViewModel`, `@Inject`, `@Module`)
- Check for `MutableStateFlow` / `LiveData` remnants (pre-MVI)

### Design Token Audit
- Count hardcoded colors remaining in composables
- Count default Material colors that should be custom tokens
- Verify dark mode coverage (all color scheme pairs defined)
- Check `PremiumTheme` wraps app root in `MainActivity`

### Native Restraint Audit
- Check for cardified settings rows, filters, or lists without a grouping reason
- Check for default Material purple/pink or dynamic color overriding the intended brand
- Check for identical corner radii and elevation across every surface
- Check for faux dashboard tiles on products that are not dashboard-led
- Check paywall emphasis comes from hierarchy and clarity, not glow, fake urgency, or effect spam

### Compose Stability Audit
- Check data classes used for UI state (stable by default)
- Identify unstable parameters in composables (List, Map without `@Immutable`)
- Look for unnecessary recompositions: `grep -r "var.*by.*mutableStateOf\|remember.*{.*mutableStateOf" --include="*.kt"`
- Verify `@Stable` or `@Immutable` annotations where needed

### Recomposition Audit
- Check for composables that read state too broadly
- Verify state hoisting patterns (state read as close to usage as possible)
- Look for lambda allocations in composition: anonymous lambdas without `remember`
- Check `derivedStateOf` usage for computed values

### Build Audit
- `./gradlew build` → exit code
- `./gradlew lint` → check for critical findings
- Check for warnings count
- Verify ProGuard/R8 rules for release builds

### Animation Audit
- Count interactive elements without micro-interactions
- Check for stock `CircularProgressIndicator` remaining
- Verify reduced-motion support (respect `Settings.Global.ANIMATOR_DURATION_SCALE`)
- Count decorative animations that do not improve orientation or feedback
- Verify confetti, shared transitions, and Lottie are reserved for rare, earned, or explanatory moments

### Icon Audit
- Count Material Icons in navigation positions
- Verify custom icon set completeness
- Check no emojis in UI
- Verify product-defining surfaces are intentional, but system-standard actions still use the clearest native iconography

### Accessibility Audit
- `contentDescription` on all interactive images and icons
- Touch targets minimum 48dp
- TalkBack traversal order makes sense
- Color contrast ratios meet WCAG AA (4.5:1 text, 3:1 large text)
- `semantics` modifiers used appropriately

### Monetization Audit
- BillingClient connection handles all `BillingResponseCode` values
- Purchase acknowledgement implemented (purchases auto-refund after 3 days without it)
- Restore purchases / entitlement checking present
- Paywall triggers at correct feature gates

## Step 4: Cross-Platform Checks

Delegate to `premium-audit` for shared checks (copy quality, general security, general accessibility).

## Step 5: Research Comparison

If `.premium/research/` exists, add competitive context to findings:
- Design quality vs competitor ratings
- Feature parity vs competitor offerings
- Monetization completeness vs competitor implementations

## Step 6: Present Report

```
Android Audit Report
════════════════════

Architecture:      ✓ Orbit MVI + Hilt across 6/6 screens
Design Tokens:     ⚠ 3 composables still use hardcoded colors
  → HomeHeader.kt:12, SettingsRow.kt:45, ProfileBadge.kt:8
Native Restraint:  ⚠ Settings screen turned into 12 cards without grouping need
Typography:        ✓ Inter via Google Fonts, full type scale
Animations:        ⚠ 2 buttons missing micro-interactions
  → SaveButton (no feedback), DeleteButton (no animation)
Icons:             ✓ Custom set, Material Icons for system only
Copy:              ✗ 6 AI-isms detected
  → Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)
Compose Stability: ✓ All state classes are data classes
Recomposition:     ⚠ 1 broad state read
  → HomeScreen.kt:34 — reads entire state in parent
Monetization:      ✓ Play Billing 7+ complete
Build:             ✓ ./gradlew build succeeds (0 critical lint findings)
Accessibility:     ⚠ 4 images missing contentDescription
Security:          ✓ EncryptedSharedPreferences, ProGuard enabled

Overall: 8/12 passing, 4 warnings, 0 failing

Recommendations:
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (create mode) design           → simplify surface hierarchy and record clearer design direction
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (refactor mode) design-tokens  → fix 3 hardcoded colors
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (refactor mode) animations     → add 2 micro-interactions
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)                        → fix 6 AI-isms
```

## Step 7: Makeover Mode (when invoked via reasoning makeover)

If this audit was invoked through `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode):
1. Auto-fix all findings per the shared detection rules' auto-fix behavior
2. Consult marketing-skills for UX-affecting changes (onboarding, paywall, pricing)
3. Record all findings and fixes in thinking-graph
4. Re-scan to verify fixes
5. Present makeover report (see `premium-core/references/makeover.md`)
