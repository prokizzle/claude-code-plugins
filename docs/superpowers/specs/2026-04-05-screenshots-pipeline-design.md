# Screenshot Pipeline — Design Spec

**Date:** 2026-04-05
**Status:** Approved
**Scope:** premium-core (orchestration, compositing, quality, metadata), premium-ios (capture, deliver), premium-android (capture, supply)

## Overview

A `screenshots` sub-command in premium-core that automates the full App Store / Play Store screenshot lifecycle: capture → compose → quality-check → metadata sync → upload. Opinionated by default — marketing-skills CRO playbook drives layout decisions automatically.

## Architecture

### Skill Location

`/premium-core screenshots` as a sub-command in the existing premium-core router. Orchestration lives in `premium-core/references/screenshots.md`. Platform-specific capture and upload delegate to reference docs in `premium-ios` and `premium-android`.

### App Repo Structure

```
.screenshots/
├── config.yaml          # Devices, languages, layout style, brand overrides
├── templates/           # Generated or custom layout templates
│   ├── hero.yaml        # First screenshot — custom composed layout
│   └── standard.yaml    # Remaining screenshots — device frame + headline
├── assets/              # Brand assets (logo, backgrounds, fonts)
├── raw/                 # Captured raw screenshots (gitignored)
├── composed/            # Final composed screenshots (committed)
└── metadata/            # Store listing text (synced with deliver/supply)
```

### Cross-Plugin Dependencies

```
marketing-skills (CRO playbook, ASO, copywriting)
    → layout style, headline strategy, screenshot order, store listing text
premium-core humanize
    → screenshot text anti-AI check
premium-core design tokens
    → colors, fonts, spacing for template generation
axiom:screenshot-validator
    → dimension validation, placeholder detection, debug indicator check
Auggie (MCP or CLI)
    → app screen discovery, category detection, key composable/view identification
fastlane (snapshot, deliver, supply)
    → capture + upload
ImageMagick
    → compositing engine
easy-frame (optional)
    → device bezels
```

## Config Format

### `.screenshots/config.yaml`

```yaml
app:
  name: "App Name"
  category: "health-fitness"
  bundle_id: "com.example.app"

platforms:
  ios:
    devices:
      - "iPhone 16 Pro Max"
      - "iPhone 16"
      - "iPad Pro 13-inch"
    capture: fastlane-snapshot
    upload: fastlane-deliver
  android:
    devices:
      - "phone"
      - "tablet-7"
      - "tablet-10"
    capture: gradle-screenshot
    upload: fastlane-supply

screenshots:
  count: 6
  order:
    - hero: "main-dashboard"
    - standard: "meditation-timer"
    - standard: "progress-tracking"
    - standard: "journal-entry"
    - standard: "settings"
    - standard: "widget-preview"

brand:
  source: design-tokens
  overrides:
    background: null
    headline_font: null
    logo: ".screenshots/assets/logo.png"

strategy: auto
language: en
```

### Template YAML (`templates/standard.yaml`)

```yaml
layout: device-frame
frame:
  style: minimal
  color: auto
text:
  position: top
  alignment: center
  max_lines: 2
  style:
    font: $brand.headline_font
    size: 64pt
    color: $brand.text_color
    weight: bold
background:
  type: solid
  value: $brand.background
padding:
  top: 120
  bottom: 80
  sides: 60
```

Template variables (`$brand.*`) resolve from the app's design tokens or `config.yaml` overrides.

## Pipeline Flow

### Step 1: Initialize (first run only)

1. Detect platform (iOS/Android/both) from project structure
2. Query Auggie for app category, key screens, existing screenshot tests
3. Consult marketing-skills for screenshot strategy:
   - Screenshot count per device
   - Which screens to showcase (category-specific conversion data)
   - Screenshot order (hero first, feature progression)
   - Layout style (framed, composed, or hybrid)
4. Generate `.screenshots/config.yaml`
5. Generate templates from design tokens (colors, fonts from the app's theme)
6. Write to `.screenshots/templates/`
7. Check tool dependencies:
   - Required: `imagemagick`, `fastlane`
   - Optional: `easy-frame`
   - Fail fast with install instructions if required tools missing

### Step 2: Capture

**iOS:**
1. Check for existing screenshot tests. If missing:
   - Query Auggie: "What are the main user-facing screens in this app?"
   - Generate `ScreenshotTests.swift` with `snapshot("ScreenName")` calls
2. Configure `Snapfile` from `config.yaml` devices
3. Run `fastlane snapshot`
4. Raw PNGs land in `.screenshots/raw/ios/`

**Android:**
1. Check for existing screenshot tests. If missing:
   - Query Auggie: "What are the main screen composables in this app?"
   - Generate Compose screenshot tests (screenshotTest or Roborazzi)
2. Configure Gradle screenshot task from `config.yaml` devices
3. Run `./gradlew screenshotTest`
4. Raw PNGs land in `.screenshots/raw/android/`

### Step 3: Compose

For each raw screenshot, apply the assigned template:

1. Load template YAML (hero or standard)
2. Resize raw screenshot to target canvas dimensions
3. Apply device frame:
   - If `easy-frame` available: use for high-quality bezels
   - Else: ImageMagick bezel overlay from bundled frame assets
4. Generate text overlay:
   - Headlines from `marketing-skills copywriting` (benefit-focused, not feature-focused)
   - ImageMagick `-annotate` with brand font, color, size from template
5. Compose onto background (solid, gradient, or image per template)
6. Export final PNG at store-required dimensions
7. Output to `.screenshots/composed/`

### Compositing Engine

ImageMagick is the primary engine — cross-platform, CI-friendly, handles everything from simple device frames to multi-layer compositions. Easy-frame is optional enhancement for device bezels.

Per-screenshot compositing pipeline:
```
raw.png → resize → device-frame → text-overlay → background-compose → final.png
```

### Step 4: Quality Pass

1. **Humanize:** Run `premium-core humanize` on all headline text — no AI-isms
2. **Validate:** Run `axiom:screenshot-validator` — dimensions, no placeholder text, no debug indicators
3. **Anti-AI visual check:** Flag if all screenshots use identical layout/spacing (the "AI template" look — no variation in composition across the set)
4. **ASO keywords:** Check if headlines contain target keywords from `app-store-optimization` skill
5. **Auto-fix:** Regenerate any failing screenshots (recompose with corrected text or layout)

### Step 5: Metadata Sync

Generate or update store listing text:
1. App description — `marketing-skills copywriting`, humanized
2. Keywords — from `app-store-optimization` research
3. What's New — generated from recent git history (commits since last release tag)
4. Promotional text — benefit-focused headline from marketing-skills
5. Write to `.screenshots/metadata/` in fastlane's expected directory format:
   - `metadata/en-US/description.txt`
   - `metadata/en-US/keywords.txt`
   - `metadata/en-US/release_notes.txt`
   - `metadata/en-US/promotional_text.txt`

### Step 6: Upload

1. **iOS:** Run `fastlane deliver` — screenshots + metadata to App Store Connect
2. **Android:** Run `fastlane supply` — screenshots + metadata to Play Console
3. **Confirmation gate:** Single pause point — show summary of what will be uploaded, wait for user approval
4. Execute upload
5. Report: what was uploaded, store API warnings, success/failure per asset

## Error Handling

| Scenario | Behavior |
|---|---|
| Missing raw screenshot | Skip with warning, don't block pipeline |
| ImageMagick render failure | Log command + error, suggest manual review |
| Font not found | Fall back to system sans-serif, warn about brand consistency |
| Device frame unavailable | Render without frame, warn |
| Fastlane auth failure | Fail with instructions to run `fastlane init` or check credentials |
| Store API rejection | Report rejection reason, suggest fix |
| Missing design tokens | Use sensible defaults (white background, system font, dark text), warn |

## Tool Dependencies

```
# Required (checked at Step 1)
imagemagick          # brew install imagemagick / apt install imagemagick
fastlane             # gem install fastlane

# Optional (enhances output)
easy-frame           # brew install easy-frame (better device bezels)
```

## Files to Create/Modify

### New Files

| File | Responsibility |
|---|---|
| `premium-core/references/screenshots.md` | 6-step pipeline orchestration flow |
| `premium-core/references/screenshots-templates.md` | Config.yaml format, template YAML format, design token extraction, template generation logic |
| `premium-core/references/screenshots-compositing.md` | ImageMagick commands per step, easy-frame integration, per-screenshot pipeline, error recovery |
| `premium-ios/references/screenshots-capture.md` | XCUITest screenshot test generation, Snapfile configuration, fastlane snapshot execution, fastlane deliver upload |
| `premium-android/references/screenshots-capture.md` | Compose screenshot test generation, Gradle configuration, fastlane supply upload |

### Modified Files

| File | Change |
|---|---|
| `premium-core/skills/premium-core/SKILL.md` | Add `screenshots` sub-command to router table |
| `premium-core/references/audit-checklist.md` | Add Screenshots audit area (dimensions, brand consistency, ASO keywords, anti-AI visual check) |
| `premium-core/.claude-plugin/plugin.json` | Bump version |
| `premium-ios/.claude-plugin/plugin.json` | Bump version |
| `premium-android/.claude-plugin/plugin.json` | Bump version |
| `.claude-plugin/marketplace.json` | Bump all affected versions |

## Localization (v2)

Architecture supports localization but v1 is English-only. When added:
- `config.yaml` gains `languages: [en, ja, de, fr]`
- Capture runs per language (fastlane snapshot already supports this)
- Text overlays generated per language from string catalogs
- Metadata written per locale directory
- Templates reused across languages (only text changes)

## Success Criteria

1. Running `/premium-core screenshots` on a project with no prior screenshot setup should produce store-ready screenshots with zero manual design work
2. Generated screenshots should not look AI-templated — variation in composition across the set
3. All headline text passes humanizer check (zero AI-isms)
4. Screenshots pass axiom:screenshot-validator (correct dimensions, no debug artifacts)
5. Metadata sync produces complete store listing text that passes humanizer
6. Upload to App Store Connect / Play Console succeeds with no manual intervention beyond the confirmation gate
