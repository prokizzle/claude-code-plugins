# Premium iOS Sub-Skills Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the monolithic `premium-ios-setup` skill into 7 verb-based sub-skills (research, init, configure, refactor, create, audit, full) with detection-first behavior.

**Architecture:** Replace single `plugins/premium-ios/skills/premium-ios-setup/SKILL.md` with 7 focused skills. Each skill detects project state, presents findings, and executes only confirmed scope. The `full` skill chains all verbs intelligently. Shared concerns (growth, humanize) delegate to `premium-core`.

**Tech Stack:** Claude Code plugin system (SKILL.md frontmatter), markdown references.

**Design doc:** `docs/plans/2026-03-16-orchestrator-sub-skills-design.md`

**Depends on:** `premium-core` plugin (Plan 1) must be implemented first.

---

## File Structure

```
plugins/premium-ios/
├── .claude-plugin/
│   └── plugin.json                    # Updated: add premium-core dependency note
├── skills/
│   ├── research/
│   │   └── SKILL.md                   # iOS-specific research (wraps core)
│   ├── init/
│   │   └── SKILL.md                   # Scaffold: Tuist, SPM deps, project structure
│   ├── configure/
│   │   └── SKILL.md                   # Configure: signing, CLAUDE.md, capabilities
│   ├── refactor/
│   │   └── SKILL.md                   # Detect + fix: architecture, design, icons
│   ├── create/
│   │   └── SKILL.md                   # Create: design system, animations, assets
│   ├── audit/
│   │   └── SKILL.md                   # iOS audit: architecture, design, build
│   └── full/
│       └── SKILL.md                   # Smart orchestrator
├── references/
│   ├── mvi-pattern.md                 # (existing, unchanged)
│   ├── native-design-tokens.md        # (existing, unchanged)
│   ├── native-theme-engine.md         # (existing, unchanged)
│   ├── native-animations.md           # (existing, unchanged)
│   ├── native-components.md           # (existing, unchanged)
│   ├── storekit-config.md             # (existing, unchanged)
│   ├── tuist-config.md                # (existing, unchanged)
│   ├── bedrock-assets.md              # (existing, unchanged)
│   └── detection-rules.md             # NEW: what to scan for per area
└── setup.sh                           # (existing, unchanged)
```

**Deleted:** `plugins/premium-ios/skills/premium-ios-setup/` (replaced by 7 new skills)

---

## Chunk 1: Detection Rules + Research Skill

### Task 1: Create detection-rules.md reference

**Files:**
- Create: `plugins/premium-ios/references/detection-rules.md`

- [ ] **Step 1: Write detection rules**

Define what to scan for each area, with signals for each status:

| Area | Signal: Missing (✗) | Signal: Needs Work (⚠) | Signal: Good (✓) |
|------|---------------------|------------------------|-------------------|
| **infra** | No `Project.swift` or `.xcodeproj` | `Tuist/` exists but `tuist generate` fails; missing SPM deps | `tuist generate && tuist build` succeeds |
| **architecture** | No clear pattern — logic in views, no DI | MVVM/MVC detected; some separation but no Factory; mixed patterns | MVI 4-file structure; `@Injected` usage; consistent |
| **design-tokens** | System colors only (`Color.blue`, `.primary`); no theme files | Custom colors but hardcoded hex in views; no `ThemeProvider` | `ColorTokens`, `TypographyTokens`, `ThemeProvider` present; views use tokens |
| **typography** | System font only, no `UIAppFonts` | Custom fonts registered but not mapped to type scale | Font files + `UIAppFonts` + `WhiteLabelConfig.fontFamily` + consistent scale |
| **animations** | No animation code beyond `.animation(.default)` | Some animations but stock spring curves; no micro-interactions | Premium effects (spray, glow, shake); custom transitions |
| **icons** | SF Symbols for everything including tab bar | Mix of SF Symbols and custom; tab bar still SF Symbols | Custom icons for nav + features; SF Symbols only for system actions |
| **copy** | No app copy written yet | Copy exists but AI-isms detected (count reported) | Humanizer has run, no AI-isms found |
| **monetization** | No `.storekit` file, no StoreManager | `.storekit` exists but products misconfigured or no paywall | StoreKit 2 + StoreManager + paywall + restore working |
| **security** | API keys hardcoded in source | Keys in config but not Keychain; missing entitlements | Keychain for secrets; proper entitlements; ATS configured |

For each area, include the specific `glob` patterns and `grep` patterns to run for detection.

For example:
```
### infra detection
glob: **/Project.swift, **/Tuist/Package.swift, **/*.xcodeproj
grep: "import ProjectDescription" in *.swift
verify: run `tuist generate` and check exit code
```

- [ ] **Step 2: Verify under 200 lines**

### Task 2: Create iOS research skill

**Files:**
- Create: `plugins/premium-ios/skills/research/SKILL.md`

- [ ] **Step 1: Write the iOS research skill**

Frontmatter:
```yaml
---
name: research
description: Use when researching iOS app competitors, design patterns, or architecture. Wraps premium-core research with iOS context — SwiftUI patterns, App Store data, iOS design trends. Triggers on 'research iOS apps', 'competitor analysis', 'iOS design inspiration'
---
```

Body structure:
1. **Gather app context** — ask for app name, category, description if not already known
2. **iOS-specific research queries** — augment user's request with iOS context:
   - Add "iOS SwiftUI" to architecture queries
   - Add "App Store" to pricing/competitor queries
   - Add "iOS design guidelines" to design queries
3. **Delegate to `/premium-core research`** with the augmented context
4. **iOS-specific post-processing** — extract iOS-relevant findings:
   - Which competitors use SwiftUI vs UIKit
   - App Store pricing tiers
   - iOS-specific design patterns (SF Symbols usage, Dynamic Island, widgets)
5. **Save results** to `.premium/research/` in the target project

- [ ] **Step 2: Verify under 300 lines, frontmatter under 1024 chars**

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/references/detection-rules.md plugins/premium-ios/skills/research/
git commit -m "feat(premium-ios): add detection rules and research sub-skill"
```

---

## Chunk 2: Init + Configure Skills

### Task 3: Create iOS init skill

**Files:**
- Create: `plugins/premium-ios/skills/init/SKILL.md`

- [ ] **Step 1: Write the init skill**

Frontmatter:
```yaml
---
name: init
description: Use when scaffolding a new iOS project or adding missing infrastructure. Detects what's missing (Tuist, SPM deps, project structure, StoreKit config) and sets it up. Triggers on 'init iOS project', 'setup Tuist', 'add dependencies', 'scaffold iOS app'
---
```

Body structure — extract from Phase 1 and Phase 4.1 of current `premium-ios-setup`:
1. **Detection** — scan using `references/detection-rules.md` for all areas, filter to `✗ missing`
2. **Present missing items** — list what needs to be created
3. **Infrastructure init** (from current Phase 1):
   - Install Tuist skills (`/find-skills tuist`)
   - Create `Project.swift` and `Tuist/Package.swift` from `references/tuist-config.md`
   - SPM deps: Factory + Nuke
   - `UIAppFonts` in Info.plist
   - Run `tuist install && tuist generate` to verify
4. **Monetization init** (from current Phase 4.1):
   - Create `.storekit` configuration if missing
   - Scaffold `StoreManager` from `references/storekit-config.md`
5. **Design system init** (from current Phase 3.1 scaffold only):
   - Create `ThemeProvider` wrapper from `references/native-theme-engine.md`
   - Create token files from `references/native-design-tokens.md`
   - This is scaffold only — `create` fills in the actual design choices
6. **CLAUDE.md init** (from current Phase 1.3):
   - Add build commands, forbidden patterns

- [ ] **Step 2: Verify under 300 lines**

### Task 4: Create iOS configure skill

**Files:**
- Create: `plugins/premium-ios/skills/configure/SKILL.md`

- [ ] **Step 1: Write the configure skill**

Frontmatter:
```yaml
---
name: configure
description: Use when configuring an existing iOS project — fix signing, update CLAUDE.md, add capabilities, configure entitlements, set up build configs. Triggers on 'configure signing', 'fix build settings', 'update CLAUDE.md', 'add entitlements'
---
```

Body structure — extract from configuration-specific parts of current phases:
1. **Detection** — scan for `⚠ needs-work` config items
2. **Present issues** — list what needs configuration
3. **Signing configuration** (from Phase 1):
   - `DEVELOPMENT_TEAM` in build settings
   - Automatic vs manual code signing
4. **CLAUDE.md update** (from Phase 1.3):
   - Check if CLAUDE.md exists and has build commands
   - Add missing sections
5. **Capabilities + entitlements** (from Phase 4.3):
   - In-App Purchase capability
   - Push notifications if needed
   - Build configurations (Debug, Release, Staging)
6. **Tuist completeness** (from Phase 4.3):
   - All resource files referenced
   - All config populated for clean `tuist generate`

- [ ] **Step 2: Verify under 300 lines**

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/skills/init/ plugins/premium-ios/skills/configure/
git commit -m "feat(premium-ios): add init and configure sub-skills"
```

---

## Chunk 3: Refactor + Create Skills

### Task 5: Create iOS refactor skill

**Files:**
- Create: `plugins/premium-ios/skills/refactor/SKILL.md`

- [ ] **Step 1: Write the refactor skill**

Frontmatter:
```yaml
---
name: refactor
description: Use when detecting and fixing issues in an existing iOS project — architecture migration (MVVM to MVI), design token inconsistencies, stock icon replacement, animation upgrades, copy fixes. Triggers on 'refactor iOS app', 'migrate to MVI', 'fix design tokens', 'replace SF Symbols', 'upgrade architecture'
---
```

Body structure — extract from Phase 2 and fix-oriented parts of Phase 3:
1. **Detection** — scan for all `⚠ needs-work` areas using `references/detection-rules.md`
2. **Present findings with specifics:**
   - Architecture: "Found MVVM in 4 screens, MVI recommended — here's each screen"
   - Design: "Found 12 hardcoded hex colors, 3 system colors in views"
   - Icons: "Found 8 SF Symbols used for primary navigation"
   - Copy: "Found 6 AI-isms across 14 strings"
3. **Architecture refactor** (from Phase 2):
   - Detect current pattern (MVVM, MVC, none)
   - Use sequential-thinking to plan migration
   - Migrate each feature to MVI 4-file structure per `references/mvi-pattern.md`
   - Set up Factory DI
4. **Design token refactor** (from Phase 3):
   - Find hardcoded colors/fonts in views
   - Replace with token references
   - Ensure `ThemeProvider` wraps app root
5. **Icon refactor** (from Phase 3.4):
   - Identify SF Symbols used for non-system-action purposes
   - Queue for replacement (either nova-canvas or custom assets)
6. **Copy refactor** — delegate to `/premium-core humanize`
7. **Research integration** — if `.premium/research/` exists, cite competitor patterns in recommendations

- [ ] **Step 2: Verify under 300 lines**

### Task 6: Create iOS create skill

**Files:**
- Create: `plugins/premium-ios/skills/create/SKILL.md`

- [ ] **Step 1: Write the create skill**

Frontmatter:
```yaml
---
name: create
description: Use when creating new design system elements, animations, typography, custom icons, or paywall views for an iOS app. Triggers on 'create design system', 'add animations', 'set up typography', 'generate icons', 'build paywall', 'create iOS design'
---
```

Body structure — extract from creative/generative parts of Phase 3 and Phase 4:
1. **Detection** — scan for `✗ missing` creative assets
2. **Present what's needed** — list creative elements to build
3. **Design system creation** (from Phase 3.1-3.2):
   - Use `/brainstorming` + sequential-thinking for theme selection
   - Choose color preset (ocean/forest/sunset/lavender/custom)
   - Apply native design tokens from `references/native-design-tokens.md`
   - Set up theme engine from `references/native-theme-engine.md`
   - Build components from `references/native-components.md`
4. **Animation creation** (from Phase 3.2):
   - Plan animation integration points with sequential-thinking
   - Implement complex animations from `references/native-animations.md`
   - Add micro-interactions per component
   - Set up navigation transitions
5. **Typography creation** (from Phase 3.3):
   - Use `google-font-downloader` skill
   - Convert woff2 to ttf, register in Tuist config
   - Map to native typography tokens
6. **Icon + illustration creation** (from Phase 3.4):
   - Use nova-canvas MCP for custom icon set
   - Tab bar icons (never SF Symbols), feature icons, settings icons
   - Generate illustrations: onboarding, empty states, headers, errors
   - Cache with Nuke
7. **Paywall creation** (from Phase 4.2):
   - Build paywall view using PremiumCard
   - Add animations (pulse, confetti on purchase)
   - Apply design tokens
8. **Research integration** — if `.premium/research/design-inspiration.json` exists, use competitor palettes and patterns to inform design choices

- [ ] **Step 2: Verify under 300 lines**

Note: This skill is likely to push the 300-line limit. If it exceeds, move the detailed component/animation recipes into a reference doc (`references/creation-recipes.md`) and keep the skill as orchestration logic.

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/skills/refactor/ plugins/premium-ios/skills/create/
git commit -m "feat(premium-ios): add refactor and create sub-skills"
```

---

## Chunk 4: Audit + Full Skills

### Task 7: Create iOS audit skill

**Files:**
- Create: `plugins/premium-ios/skills/audit/SKILL.md`

- [ ] **Step 1: Write the iOS audit skill**

Frontmatter:
```yaml
---
name: audit
description: Use when auditing an iOS project for quality issues. Checks architecture, design consistency, build health, monetization, accessibility, and security. Can target specific area or run full audit. Triggers on 'audit iOS app', 'check iOS quality', 'iOS pre-launch audit', 'audit design tokens'
---
```

Body structure — extract from Phase 5 + detection-as-audit:
1. **Area targeting** — if user passes area arg, audit only that. Otherwise audit all.
2. **Run detection** — use `references/detection-rules.md` to classify all areas
3. **iOS-specific checks** (from Phase 5):
   - Run `/axiom:audit` for concurrency, accessibility, performance, SwiftUI, security
   - Verify `tuist generate && tuist build` succeeds
   - All features follow MVI pattern
   - Design tokens applied consistently (no hardcoded colors/fonts)
   - Animations integrated (no stock defaults in premium sections)
   - StoreKit subscriptions testable
   - No critical Axiom findings
4. **Cross-platform checks** — delegate to `/premium-core audit` for accessibility, security, copy quality
5. **Report** — present per-area results:
   ```
   Architecture:  ✓ MVI + Factory across 6 screens
   Design Tokens: ⚠ 3 views still use hardcoded colors
   Typography:    ✓ Inter font mapped to type scale
   Animations:    ⚠ No micro-interactions on 2 buttons
   Icons:         ✓ Custom icon set, SF Symbols only for system actions
   Copy:          ✗ Humanizer not run — 8 AI-isms detected
   Monetization:  ✓ StoreKit 2 configured, paywall implemented
   Security:      ✓ No hardcoded keys, Keychain used
   Build:         ✓ tuist generate && build succeeds
   ```
6. **Recommendations** — for each ⚠/✗ item, suggest which verb to run

- [ ] **Step 2: Verify under 300 lines**

### Task 8: Create iOS full skill

**Files:**
- Create: `plugins/premium-ios/skills/full/SKILL.md`

- [ ] **Step 1: Write the smart orchestrator**

Frontmatter:
```yaml
---
name: full
description: Use when doing a complete premium iOS transformation. Smart orchestrator that detects project state, runs research, and chains init/configure/refactor/create/growth/humanize/audit — skipping what's already done. Triggers on 'premium iOS full', 'transform my iOS app', 'full premium setup', 'make my iOS app premium'
---
```

Body structure — thin dispatcher with intelligence:
1. **App context** — ask for app name, category, description
2. **Research** (if no `.premium/research/` exists):
   - Invoke `research` skill with app context
   - Save results for downstream verbs
3. **Full detection** — run detection for ALL areas, cache to `.premium/detection/status.json`
4. **Present status matrix** — show full ✗/⚠/✓ grid to user, ask for confirmation
5. **Chain verbs** — execute in order, skipping based on status:
   - `init` → only ✗ missing items
   - **Gate: verify build succeeds**
   - `configure` → only ⚠ config items
   - **Gate: verify build still succeeds**
   - `refactor` → only ⚠ code items
   - **Gate: user reviews changes**
   - `create` → only ✗ creative items
   - **Gate: user reviews design choices**
   - `/premium-core growth` → skips completed CRO steps
   - `/premium-core humanize` → copy audit
   - `audit` → final verification pass
6. **Final report** — what was done, what remains, quality scores

The `full` skill should NOT contain implementation details — it delegates everything to the sub-skills. It's orchestration logic only.

- [ ] **Step 2: Verify under 300 lines** (should be well under — this is just orchestration)

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-ios/skills/audit/ plugins/premium-ios/skills/full/
git commit -m "feat(premium-ios): add audit and full orchestrator sub-skills"
```

---

## Chunk 5: Migration + Cleanup

### Task 9: Update plugin.json

**Files:**
- Modify: `plugins/premium-ios/.claude-plugin/plugin.json`

- [ ] **Step 1: Update description and keywords**

Update `description` to reflect verb-based skills:
```json
{
  "name": "premium-ios",
  "description": "Premium iOS app skills: research, init, configure, refactor, create, audit, and full orchestrator. Tuist, MVI + Factory, native design system, StoreKit 2, Bedrock assets. Requires premium-core plugin.",
  "version": "2.0.0",
  ...
  "keywords": [
    "ios", "premium", "design-system", "tuist", "mvi", "factory",
    "storekit", "bedrock", "nova-canvas", "swiftui", "design-tokens",
    "theming", "animations", "research", "refactor", "audit"
  ]
}
```

Bump version to 2.0.0 to reflect the breaking change in skill structure.

### Task 10: Remove old monolithic skill

**Files:**
- Delete: `plugins/premium-ios/skills/premium-ios-setup/SKILL.md`
- Delete: `plugins/premium-ios/skills/premium-ios-setup/` (directory)

- [ ] **Step 1: Verify all content has been migrated**

Cross-check each section of the old SKILL.md against the new skills:
- Phase 1 (Infrastructure) → `init` + `configure`
- Phase 2 (Architecture) → `refactor`
- Phase 3 (Design System) → `create` + `refactor` (for fixes)
- Phase 3.5 (Growth) → `/premium-core growth`
- Phase 4 (Monetization) → `init` (setup) + `create` (paywall)
- Phase 5 (Audit) → `audit`
- Prerequisites → `full` (checks at start)
- Quick Reference → keep in each relevant skill or in a reference doc

- [ ] **Step 2: Delete the old skill**

```bash
rm -r plugins/premium-ios/skills/premium-ios-setup/
```

- [ ] **Step 3: Also remove swiftui-ui-kit skill if it was superseded**

Check if `plugins/premium-ios/skills/swiftui-ui-kit/` still has independent value or was folded into `create`. If folded, remove it.

### Task 11: Update marketplace.json description

**Files:**
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Update premium-ios entry**

```json
{
  "name": "premium-ios",
  "source": "./plugins/premium-ios",
  "description": "Premium iOS app skills — research, init, configure, refactor, create, audit, and full orchestrator. Tuist, MVI + Factory, native SwiftUI design system, StoreKit 2, Bedrock assets",
  "version": "2.0.0",
  "category": "ios",
  "keywords": ["ios", "premium", "design-system", "tuist", "mvi", "storekit", "swiftui", "research", "refactor", "audit"]
}
```

### Task 12: Validate complete structure

- [ ] **Step 1: Verify all 7 skills exist**

```bash
find plugins/premium-ios/skills -name "SKILL.md" | sort
```

Expected:
```
plugins/premium-ios/skills/audit/SKILL.md
plugins/premium-ios/skills/configure/SKILL.md
plugins/premium-ios/skills/create/SKILL.md
plugins/premium-ios/skills/full/SKILL.md
plugins/premium-ios/skills/init/SKILL.md
plugins/premium-ios/skills/refactor/SKILL.md
plugins/premium-ios/skills/research/SKILL.md
```

- [ ] **Step 2: Verify old skill is gone**

```bash
ls plugins/premium-ios/skills/premium-ios-setup/ 2>/dev/null && echo "ERROR: old skill still exists" || echo "OK: removed"
```

- [ ] **Step 3: Verify all SKILL.md frontmatter is valid**

For each SKILL.md: `name` and `description` present, description starts with "Use when", under 1024 chars, body under 300 lines.

- [ ] **Step 4: Verify references are intact**

```bash
ls plugins/premium-ios/references/
```

Expected: All existing reference files plus new `detection-rules.md`.

- [ ] **Step 5: Commit migration**

```bash
git add -A plugins/premium-ios/ .claude-plugin/marketplace.json
git commit -m "feat(premium-ios): migrate monolithic skill to 7 verb-based sub-skills

BREAKING: premium-ios-setup skill replaced by:
  research, init, configure, refactor, create, audit, full

Each skill detects project state before acting.
Shared growth/humanize/audit concerns delegate to premium-core."
```
