# watchOS Audit

Final quality verification across all 14 detection areas plus watch-specific quality checks.

## Step 1: Run Full Detection

Execute all 14 areas from `references/detection-rules.md`:
1. infra
2. project-config
3. architecture
4. design-tokens
5. typography
6. complications
7. glanceability
8. haptics
9. connectivity
10. icons
11. copy
12. monetization
13. security
14. notifications

Cache results to `.premium/detection/watch-audit.json`.

## Step 2: Present Status Matrix

```
watchOS Audit Report for {App Name}
════════════════════════════════════

  infra:              ✓ Watch target builds
  project-config:     ✓ CLAUDE.md has watch commands
  architecture:       ✓ MVI + Factory DI
  design-tokens:      ✓ High-contrast watch palette
  typography:         ✓ SF Compact/Rounded, 12pt minimum
  complications:      ⚠ Only circular family — add rectangular
  glanceability:      ✓ All screens ≤4 metrics
  haptics:            ✓ Haptic map covers all actions
  connectivity:       ✓ Bidirectional + offline fallback
  icons:              ⚠ Missing complication icons
  copy:               ✓ Ultra-concise, no AI-isms
  monetization:       ✓ Entitlements synced from iOS
  security:           ✓ No secrets, AOD redaction
  notifications:      ✓ Custom layouts + actionable

Score: 12/14 ✓  |  2/14 ⚠  |  0/14 ✗
```

## Step 3: Watch-Specific Quality Checks

Beyond the 14 detection areas, run these watch-specific quality gates:

### 3.1 Glanceability Test

For each watch screen, verify:
- [ ] Hero metric visible without scrolling
- [ ] Total data points on screen ≤ 4
- [ ] No text below 12pt
- [ ] Loading states show last-known data (no spinners)
- [ ] Labels ≤ 20 characters

Scoring:
- **Pass:** All screens meet all criteria
- **Partial:** 1–2 screens fail 1 criterion
- **Fail:** Multiple screens fail or spinner detected

### 3.2 Interaction Budget

For each user flow, count taps to complete primary action:
- [ ] Primary action reachable in ≤ 1 tap from main screen
- [ ] Secondary actions reachable in ≤ 2 taps
- [ ] Settings/config reachable in ≤ 3 taps
- [ ] No flow requires more than 5 taps total
- [ ] Digital Crown alternatives provided where appropriate

Scoring:
- **Pass:** Primary action = 1 tap, no flow > 5 taps
- **Partial:** Primary action = 2 taps, or one flow > 5 taps
- **Fail:** Primary action > 2 taps, or multiple flows > 5 taps

### 3.3 Navigation Depth

- [ ] Maximum navigation stack depth ≤ 3 levels
- [ ] Back navigation is always available (no dead ends)
- [ ] Navigation pattern matches category recommendation from `design-patterns.md`

Scoring:
- **Pass:** ≤ 3 levels, consistent pattern
- **Partial:** 4 levels in one flow
- **Fail:** > 4 levels or dead-end screens

### 3.4 Haptic Appropriateness

- [ ] All user-initiated actions have haptic feedback
- [ ] No haptics on passive events (data loading, background refresh)
- [ ] Haptic types match the event semantics (success for confirmation, etc.)
- [ ] No more than 3 haptics per 10-second window in any flow
- [ ] Digital Crown haptics enabled for scroll views

Scoring:
- **Pass:** All criteria met
- **Partial:** 1–2 actions missing haptics, or 1 wrong type
- **Fail:** No haptic strategy or over-haptic

### 3.5 Battery Impact

- [ ] Background refresh interval ≥ 15 minutes (non-workout)
- [ ] No continuous sensor polling outside active sessions
- [ ] `WKExtendedRuntimeSession` only for legitimate use cases
- [ ] All background tasks call `setTaskCompleted`
- [ ] Complication timeline refresh is not aggressive (≥ 30 min)
- [ ] Network requests are batched, not chatty

Scoring:
- **Pass:** All criteria met
- **Partial:** 1 concern (e.g., refresh interval too short)
- **Fail:** Continuous polling or leaked background tasks

### 3.6 Always-On Display

- [ ] Main screen has AOD variant (checks `isLuminanceReduced`)
- [ ] Sensitive data redacted in AOD mode
- [ ] Animations disabled in AOD mode
- [ ] Colors dimmed to ~70%
- [ ] Time-dependent data uses `TimelineView(.everyMinute)`

Scoring:
- **Pass:** Full AOD implementation
- **Partial:** AOD exists but missing redaction or dimming
- **Fail:** No AOD handling

## Step 4: Axiom Deep Analysis

For areas scoring ⚠ or failing quality checks, suggest Axiom deep analysis:

| Issue | Axiom Skill |
|-------|-------------|
| Architecture concerns | `npx skills use CharlesWiltgen/Axiom@axiom-ios-ui` (SwiftUI patterns) |
| Performance / battery | `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance` (profiling, battery) |
| Concurrency issues | `npx skills use CharlesWiltgen/Axiom@axiom-ios-concurrency` (actors, Sendable) |
| Data flow problems | `npx skills use CharlesWiltgen/Axiom@axiom-ios-data` (SwiftData, Codable) |
| Network optimization | `npx skills use CharlesWiltgen/Axiom@axiom-ios-networking` (URLSession) |
| Build failures | `npx skills use CharlesWiltgen/Axiom@axiom-ios-build` (Xcode, SPM) |
| Accessibility gaps | `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` (VoiceOver, Dynamic Type) |

Present:
> "{Area} scored ⚠. Run `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance` for deep battery impact analysis?"

## Step 5: Final Report

Present the complete audit:

```
═══════════════════════════════════════════
  watchOS Audit Report — {App Name}
═══════════════════════════════════════════

  Detection Areas           Score
  ─────────────────────────────────
  infra                     ✓
  project-config            ✓
  architecture              ✓
  design-tokens             ✓
  typography                ✓
  complications             ⚠
  glanceability             ✓
  haptics                   ✓
  connectivity              ✓
  icons                     ⚠
  copy                      ✓
  monetization              ✓
  security                  ✓
  notifications             ✓

  Watch Quality Checks      Score
  ─────────────────────────────────
  Glanceability test        Pass
  Interaction budget        Pass
  Navigation depth          Pass
  Haptic appropriateness    Pass
  Battery impact            Pass
  Always-on display         Partial

  Overall: 12/14 areas ✓  |  6/7 quality checks Pass

  Remaining Items:
  1. Add rectangular complication family
  2. Create complication-specific icons
  3. Add AOD redaction for balance screen

  Recommendations:
  - Run `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance` for battery profiling
  - Run `npx skills use CharlesWiltgen/Axiom@axiom-ios-accessibility` for VoiceOver audit
═══════════════════════════════════════════
```

## Comparison (if research available)

If `npx skills use feeling-mindful/feeling-mindful-plugins@premium-watch` (research mode) was run earlier, compare:
- Complication families vs top competitors
- Feature parity with competitive watch apps
- Pricing model alignment
- UX differentiators achieved
