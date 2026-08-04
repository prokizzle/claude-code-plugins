# Expo Audit

Run the anti-AI-slop checklist at the end of `premium-core/references/design/principles.md` as part of every audit — it is the check the rest of this file does not perform.

Platform-specific quality audit for Expo/RN projects.

## Step 0: Product Marketing Context

Check .agents/product-marketing-context.md. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context`.

## Step 1: Parse Target Area

If user specified area, audit only that. Otherwise, audit all 18 areas — the 13 infrastructure
areas plus the 5 visual-quality areas (animations, icons, copy, rendering-complexity,
ai-ui-patterns). Do not skip the visual-quality five: they are the only areas that detect whether
the app looks machine-generated, and a codebase can pass every infrastructure area without them.

## Step 2: Run Detection

Use `references/detection-rules.md`. Classify each as missing, needs-work, or good.

For the visual-quality areas, grade against the stated thresholds in
`premium-core/references/design/principles.md` rather than on grep counts alone — the greps locate
candidates, the principle decides the grade.

## Step 3: Deep Analysis (Axiom)

| Area | Axiom Agent |
|------|------------|
| architecture | npx skills use CharlesWiltgen/Axiom@axiom-swiftui-architecture |
| design-tokens | npx skills use CharlesWiltgen/Axiom@axiom-design |
| components | npx skills use CharlesWiltgen/Axiom@axiom-accessibility |
| monetization | npx skills use CharlesWiltgen/Axiom@axiom-payments |
| security | npx skills use CharlesWiltgen/Axiom@axiom-security |
| observability | npx skills use CharlesWiltgen/Axiom@axiom-build |
| notifications | npx skills use CharlesWiltgen/Axiom@axiom-integration |
| ios26-modernization | npx skills use CharlesWiltgen/Axiom@axiom-swiftui |

## Step 4: Expo-Specific Checks

eas build:configure          # Verify eas.json valid
npx expo-doctor              # Catch incompatible deps
npx expo export --platform ios --output-dir .premium/audit/bundle  # Bundle analysis

## Step 5: Present Findings Matrix

Audit Results for {App Name}

  infra:                check Expo + EAS configured
  architecture:         check Zustand stores, Expo Router
  design-tokens:        check theme tokens, Unistyles config
  animations:           check Reanimated springs, layout transitions, reduced-motion
  icons:                check custom collection vs @expo/vector-icons in nav
  copy:                 check AI-isms via humanize
  rendering-complexity: stock | mixed | graphics-rich
  ai-ui-patterns:       check card-ification, blur overuse, uniform spacing, hero abuse
  ...

Priority fixes by severity.

## Step 6: Implement Fixes

For each approved area, invoke relevant skill or apply fix using patterns from expo-strategy.md.
