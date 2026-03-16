---
name: audit
description: Use when running a cross-platform quality audit on accessibility, security, performance, and copy quality. Can target specific area or run full audit. Triggers on 'audit app', 'check quality', 'pre-launch checklist', 'accessibility audit', 'security review', 'performance check'
---

# Cross-Platform Audit

Runs quality checks across accessibility, security, performance, copy, and monetization. Can target a specific area or audit everything.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit accessibility` → run accessibility checks only
- `audit security` → run security checks only
- `audit performance` → run performance checks only
- `audit copy` → run copy quality checks only
- `audit monetization` → run monetization checks only
- `audit` (no arg) → run all checks

## Step 2: Detect Platform

Identify project type to adjust checks:

| Signal | Platform |
|--------|----------|
| `*.xcodeproj` or `Project.swift` | iOS |
| `build.gradle.kts` or `settings.gradle.kts` | Android |
| `next.config.*` or `package.json` with `next` dep | Next.js |
| `astro.config.*` | Astro |

Multiple platforms may be detected (e.g., monorepo). Audit all detected platforms.

## Step 3: Run Checks

Execute checks from `references/audit-checklist.md` for each targeted area.

**For each check:**
1. Run the verification command or inspection
2. Classify result as ✓ passing, ⚠ warning, or ✗ failing
3. Record specific findings (file paths, line numbers, values)

### Platform-specific extensions

After running cross-platform checks, suggest platform-specific audits:

- **iOS:** "Run `/premium-ios:audit` for Axiom checks (concurrency, SwiftUI patterns, memory)"
- **Android:** "Run `/premium-android:audit` for Compose stability, recomposition, ProGuard"
- **Next.js:** "Run `/premium-nextjs:audit` for Core Web Vitals, bundle analysis, Lighthouse"
- **Astro:** "Run `/premium-astro:audit` for island hydration, zero-JS verification, Content Collections"

## Step 4: Research Comparison

If `.premium/research/competitors.json` exists, add competitive context:

```
Design quality: ⚠ Below competitor average
  Your app: basic system colors, no custom theme
  Competitors: 4/5 use custom color schemes with dark mode support

Pricing: ✓ Aligned with market
  Your pricing: $9.99/mo
  Market range: $7.99-14.99/mo
```

## Step 5: Present Report

```
Cross-Platform Audit Report
═══════════════════════════

Accessibility:  ⚠ 2 warnings
  ⚠ 3 buttons missing accessibility labels (ButtonA.swift:12, ButtonB.swift:8, ...)
  ⚠ 2 color pairs below 4.5:1 contrast ratio
  ✓ Dynamic Type supported
  ✓ Motion reduction respected

Security:       ✓ Passing
  ✓ No hardcoded secrets
  ✓ .env gitignored
  ✓ Keychain used for token storage

Performance:    ✓ Passing
  ✓ Bundle size: 12MB
  ✓ Images cached with Nuke
  ✓ Lazy loading implemented

Copy:           ✗ 6 AI-isms detected
  Run: /premium-core:humanize

Monetization:   ✓ Passing
  ✓ StoreKit 2 configured
  ✓ Restore purchases implemented
  ✓ Paywall triggers at correct gates

Overall: 3/5 areas passing, 1 warning, 1 failing
```

## Step 6: Recommendations

For each ⚠ or ✗ finding, suggest the specific verb to fix it:

| Finding | Fix With |
|---------|----------|
| Missing accessibility labels | `/premium-ios:refactor` (accessibility area) |
| AI-isms in copy | `/premium-core:humanize` |
| Hardcoded secrets | `/premium-ios:configure` (security area) |
| No design tokens | `/premium-ios:create` (design area) |
| No paywall | `/premium-ios:create` (monetization area) |
| Incomplete onboarding CRO | `/premium-core:growth` |
