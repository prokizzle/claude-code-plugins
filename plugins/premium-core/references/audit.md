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

## Step 2b: Load Detection Rules

Load the universal anti-AI detection rules:
- Read `references/shared/anti-ai-detection-rules.md` — categories 1-11
- Read the platform-specific `detection-rules.md` from the active plugin — categories 12-15

These are the source of truth for what to scan and how to fix.

## Step 3: Run Checks

Execute checks from `references/audit-checklist.md` for each targeted area.

**For each check:**
1. Run the verification command or inspection
2. Classify result as ✓ passing, ⚠ warning, or ✗ failing
3. Record specific findings (file paths, line numbers, values)

### Platform-specific extensions

After running cross-platform checks, suggest platform-specific audits:

- **iOS:** "Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (audit mode) for Axiom checks (concurrency, SwiftUI patterns, memory)"
- **Android:** "Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-android` (audit mode) for Compose stability, recomposition, ProGuard"
- **Next.js:** "Run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (audit mode) for Core Web Vitals, bundle analysis, Lighthouse"
- **Astro:** "Run `npx skills use feeling-mindful/feeling-mindful-plugins@astro` (audit mode) for island hydration, zero-JS verification, Content Collections"

## Step 3b: External Signal Sources (optional)

If available, query additional signal sources in parallel with native checks:

**Auggie (MCP preferred, CLI fallback):** Query codebase architecture, conventions, dependency chains. Contextualizes native findings and discovers relationship-based antipatterns. See `references/shared/auggie-integration.md`.

**vibe-check-mcp:** Query for architecture drift, complexity growth, structural quality. See `references/shared/vibe-check-integration.md`.

**Factory Droids:** Run `droid exec` audit prompts per category. See `references/shared/factory-integration.md`.

Merge external findings with native findings. Deduplicate by file:line:category. Tag each finding with its source.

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

### Example Report Output (with anti-AI categories)

```
Platform: iOS (SwiftUI, iOS 26)
Signal Sources: Native ✓ | Auggie ✓ | vibe-check ✓ | Factory ✗

Code Structure:  ✗ 3 single-use abstractions, 1 God class
Error Handling:  ✗ 5 empty catch blocks, 2 silent try?
Architecture:    ✗ 2 cargo-cult singletons, 1 redundant layer
Testing:         ✗ Coverage theater (92% coverage, 0.3 assertion density)
Security:        ✓ No issues
Performance:     ✗ 1 N+1 query
Naming:          ✗ 4 generic function names, 2 generic file names
Comments:        ✗ 12 AI disclaimer comments, 3 restating comments
Dependencies:    ✓ No issues
Copy:            ✗ 6 AI-isms detected
Accessibility:   ✓ Passed
Monetization:    ✓ Passed

Auto-fixable: 38/42 (90%)
Playbook-fixable: 3/42 (7%) via marketing-skills
Novel decisions: 1/42 (2%)
```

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
  Run: `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)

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
| Missing accessibility labels | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (refactor mode, accessibility area) |
| AI-isms in copy | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) |
| Hardcoded secrets | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (configure mode, security area) |
| No design tokens | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode, design area) |
| No paywall | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-ios` (create mode, monetization area) |
| Incomplete onboarding CRO | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (growth mode) |

## Full Makeover Mode

When invoked via `npx skills use feeling-mindful/feeling-mindful-plugins@reasoning` (makeover mode) or as part of a `full` orchestrator run, the audit switches to makeover mode:

1. All findings are auto-fixed (not just reported)
2. Thinking-graph records all findings, fixes, and learnings
3. Marketing-skills playbooks are consulted for UX-affecting changes
4. Only truly novel product decisions pause for user input

See `references/makeover.md` for the complete 9-step flow.
