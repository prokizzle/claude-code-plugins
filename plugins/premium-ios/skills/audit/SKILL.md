---
name: audit
description: Use when auditing an iOS project for quality. Checks architecture, design consistency, build health, monetization, accessibility, security. Can target specific area or run full audit. Triggers on 'audit iOS app', 'check iOS quality', 'iOS pre-launch audit', 'audit design tokens', 'audit architecture'
---

# iOS Audit

Platform-specific quality audit for iOS projects. Combines detection-based assessment with Axiom tooling and cross-platform checks.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit architecture` → MVI pattern compliance only
- `audit design` → design token consistency only
- `audit build` → Tuist build verification only
- `audit monetization` → StoreKit configuration only
- `audit` (no arg) → run everything

## Step 2: Run Detection

Scan all areas using `references/detection-rules.md`. This gives the baseline ✗/⚠/✓ status for every area.

## Step 3: iOS-Specific Deep Checks

Beyond detection signals, run deeper iOS-specific audits:

### Architecture Audit
- Count features with full MVI 4-file pattern vs partial
- Check for logic leaks in view bodies
- Verify Factory DI wiring consistency
- Check for `@StateObject` remnants (pre-MVI)

### Design Token Audit
- Count hardcoded colors remaining in views
- Count system color references that should be tokens
- Verify dark mode coverage (all token pairs defined)
- Check ThemeProvider wraps app root

### Build Audit
- `tuist generate && tuist build` → exit code
- Check for warnings count
- Verify all resources referenced in Tuist config

### Animation Audit
- Count interactive elements without micro-interactions
- Check for stock `.animation(.default)` remaining
- Verify reduced-motion support (`accessibilityReduceMotion`)

### Icon Audit
- Count SF Symbols in navigation positions
- Verify custom icon set completeness
- Check no emojis in UI

### Monetization Audit
- `.storekit` products configured and valid
- `StoreManager` handles all cases (purchase, restore, error)
- Paywall triggers at correct gates
- Entitlements checked before gated features

## Step 4: Axiom Integration

Invoke Axiom auditors for deep platform analysis:

```
/axiom:audit
```

This checks:
- **Concurrency:** Swift 6 readiness, data race safety
- **Accessibility:** VoiceOver, Dynamic Type, color contrast
- **Performance:** memory patterns, energy usage
- **SwiftUI:** best practices, layout issues
- **Security:** privacy, transport security

Report Axiom findings alongside detection findings.

## Step 5: Cross-Platform Checks

Delegate to `premium-core:audit` for shared checks (copy quality, general security, general accessibility).

## Step 6: Research Comparison

If `.premium/research/` exists, add competitive context to findings:
- Design quality vs competitor ratings
- Feature parity vs competitor offerings
- Monetization completeness vs competitor implementations

## Step 7: Present Report

```
iOS Audit Report
════════════════

Architecture:   ✓ MVI + Factory across 6/6 screens
Design Tokens:  ⚠ 3 views still use hardcoded colors
  → HomeHeader.swift:12, SettingsRow.swift:45, ProfileBadge.swift:8
Typography:     ✓ Inter font, full type scale
Animations:     ⚠ 2 buttons missing micro-interactions
  → SaveButton (no feedback), DeleteButton (no shake)
Icons:          ✓ Custom set, SF Symbols for system only
Copy:           ✗ 6 AI-isms detected
  → Run /premium-core:humanize
Monetization:   ✓ StoreKit 2 complete
Build:          ✓ tuist generate && build succeeds (0 warnings)
Security:       ✓ Keychain, ATS enabled, no hardcoded keys
Axiom:          ⚠ 2 concurrency warnings
  → FeatureIntent.swift:34 — missing @MainActor
  → NetworkService.swift:67 — Sendable conformance

Overall: 6/9 passing, 3 warnings, 0 failing

Recommendations:
  /premium-ios:refactor design-tokens  → fix 3 hardcoded colors
  /premium-ios:refactor animations     → add 2 micro-interactions
  /premium-core:humanize               → fix 6 AI-isms
```
