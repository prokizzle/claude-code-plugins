---
name: cross-reference-checker
description: Verify cross-references between premium plugin reference docs — component names, file paths, skill invocations
---

# Cross-Reference Checker

Verify that all cross-references in premium plugin reference docs resolve correctly.

## What to Check

### 1. Component name references
When a reference doc mentions a component (e.g. `ChromelessNavContainer`, `StrategyDashboardCard`, `BrandedSettingsCard`), verify the component is actually defined in one of the referenced files.

Scan all `.md` files in `plugins/premium-ios/references/` for Swift struct/class names, then check that every reference to those names points to a file where they're defined.

### 2. File path references
When a doc says `references/visual-strategies.md` or `references/omnilottie.md`, verify the file exists.

```bash
# Extract all references/*.md mentions
grep -roh 'references/[a-z0-9-]*\.md' plugins/premium-ios/ | sort -u | while read ref; do
  if [ ! -f "plugins/premium-ios/$ref" ]; then
    echo "BROKEN: $ref referenced but does not exist"
  fi
done
```

### 3. Skill invocation references
When a doc says "invoke `/premium-ios create`" or "use `axiom-swiftui-layout` skill", verify the skill exists.

### 4. Removed component references
Check for references to components that were removed:
- `PremiumStatCard` (replaced by `StrategyDashboardCard`)
- `PremiumSectionHeader` (replaced by strategy patterns)
- `PremiumEmptyState` (replaced by `StrategyEmptyState`)

```bash
grep -rn 'PremiumStatCard\|PremiumSectionHeader\|PremiumEmptyState' plugins/premium-ios/references/ plugins/premium-ios/skills/
```

Any hits outside of "replaced by" context notes are stale references.

## Output

Report:
- Total cross-references checked
- Broken references (with file:line)
- Stale component references
- All-clear if everything resolves
