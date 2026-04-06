# Screenshot Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `screenshots` sub-command to premium-core that automates the full App Store / Play Store screenshot lifecycle — capture, compose, quality-check, metadata sync, and upload.

**Architecture:** A new sub-command in the premium-core router loads `references/screenshots.md` (6-step orchestration). Three supporting references handle templates, compositing, and platform-specific capture. Platform capture delegates live in premium-ios and premium-android.

**Tech Stack:** Claude Code plugin skills (SKILL.md + references), ImageMagick (compositing), fastlane (snapshot/deliver/supply), easy-frame (optional device bezels), marketing-skills (CRO/ASO), Auggie (codebase queries)

**Spec:** `docs/superpowers/specs/2026-04-05-screenshots-pipeline-design.md`

---

## File Map

### New Files

| File | Responsibility |
|---|---|
| `plugins/premium-core/references/screenshots.md` | 6-step pipeline orchestration: init → capture → compose → quality → metadata → upload |
| `plugins/premium-core/references/screenshots-templates.md` | config.yaml format, template YAML format, design token extraction, template generation |
| `plugins/premium-core/references/screenshots-compositing.md` | ImageMagick commands, easy-frame integration, per-screenshot compositing pipeline |
| `plugins/premium-ios/references/screenshots-capture.md` | XCUITest generation, Snapfile config, fastlane snapshot + deliver |
| `plugins/premium-android/references/screenshots-capture.md` | Compose screenshot test generation, Gradle config, fastlane supply |

### Modified Files

| File | Change |
|---|---|
| `plugins/premium-core/skills/premium-core/SKILL.md` | Add `screenshots` row to sub-commands table |
| `plugins/premium-core/references/audit-checklist.md` | Add Screenshots audit section |
| `plugins/premium-core/.claude-plugin/plugin.json` | Bump version to 2.3.0 |
| `plugins/premium-ios/.claude-plugin/plugin.json` | Bump version to 4.3.0 |
| `plugins/premium-android/.claude-plugin/plugin.json` | Bump version to 2.9.0 |
| `.claude-plugin/marketplace.json` | Sync all affected versions |

---

## Task 1: Create Screenshot Pipeline Orchestration Reference

**Files:**
- Create: `plugins/premium-core/references/screenshots.md`

- [ ] **Step 1: Write the orchestration reference**

Create `plugins/premium-core/references/screenshots.md` with this content:

```markdown
# Screenshot Pipeline

Automates the full App Store / Play Store screenshot lifecycle. Run `/premium-core screenshots` for the complete pipeline, or pass a step name to run individually.

## Prerequisites

```bash
# Required
command -v magick >/dev/null 2>&1 || command -v convert >/dev/null 2>&1  # ImageMagick
command -v fastlane >/dev/null 2>&1                                       # Fastlane

# Optional (enhances device bezels)
command -v easy-frame >/dev/null 2>&1
```

If required tools are missing, fail fast:
- ImageMagick: `brew install imagemagick` (macOS) / `apt install imagemagick` (Linux)
- Fastlane: `gem install fastlane` or `brew install fastlane`

## Sub-Steps

| Step | Command | Purpose |
|---|---|---|
| init | `/premium-core screenshots init` | First-run setup — generate config, templates, detect screens |
| capture | `/premium-core screenshots capture` | Run screenshot tests, output raw PNGs |
| compose | `/premium-core screenshots compose` | Apply templates — frames, text, backgrounds |
| quality | `/premium-core screenshots quality` | Humanize text, validate dimensions, ASO check |
| metadata | `/premium-core screenshots metadata` | Generate store listing text |
| upload | `/premium-core screenshots upload` | Push to App Store Connect / Play Console |
| (none) | `/premium-core screenshots` | Run all 6 steps in sequence |

## Step 1: Initialize

**Run once per project, or when screenshot strategy needs refresh.**

1. Detect platforms from project structure:
   - iOS: presence of `*.xcodeproj`, `*.xcworkspace`, `Package.swift`, or `Tuist/`
   - Android: presence of `build.gradle`, `build.gradle.kts`, or `settings.gradle`
   - Both: both sets present

2. Query Auggie for app context:
   ```
   codebase-retrieval({
     information_request: "What is this app's category, main user-facing screens, and any existing screenshot or UI tests?",
     directory_path: "<project root>"
   })
   ```

3. Consult marketing-skills for screenshot strategy:
   - Invoke `app-store-optimization` skill for keyword research
   - Invoke `copywriting` skill for headline strategy
   - Determine: screenshot count, screen selection, order, layout style
   - Use category-specific conversion data to pick layout (framed vs composed vs hybrid)

4. Extract design tokens:
   - iOS: scan for `Color` extensions, `Font` extensions, asset catalogs
   - Android: scan `Theme.kt`, `Color.kt`, `Type.kt`, `colors.xml`
   - Web: scan Tailwind config, CSS variables

5. Generate `.screenshots/config.yaml` — see `references/screenshots-templates.md` for format

6. Generate templates from design tokens — see `references/screenshots-templates.md` for generation logic

7. Create directory structure:
   ```
   .screenshots/
   ├── config.yaml
   ├── templates/
   │   ├── hero.yaml
   │   └── standard.yaml
   ├── assets/
   ├── raw/          (add to .gitignore)
   ├── composed/
   └── metadata/
   ```

8. Add `.screenshots/raw/` to `.gitignore`

## Step 2: Capture

**Generates raw screenshots from the running app.**

Read `.screenshots/config.yaml` for platform and device configuration.

### iOS Capture

Read `premium-ios/references/screenshots-capture.md` and follow its instructions:
1. Check for existing screenshot test target
2. If missing, generate `ScreenshotTests.swift` using Auggie to discover key screens
3. Configure `Snapfile` from config.yaml devices
4. Run `fastlane snapshot`
5. Move output to `.screenshots/raw/ios/`

### Android Capture

Read `premium-android/references/screenshots-capture.md` and follow its instructions:
1. Check for existing screenshot tests
2. If missing, generate Compose screenshot tests using Auggie
3. Configure Gradle screenshot task
4. Run `./gradlew screenshotTest`
5. Move output to `.screenshots/raw/android/`

## Step 3: Compose

**Applies templates to raw screenshots — device frames, text, backgrounds.**

Read `references/screenshots-compositing.md` for the full compositing pipeline.

For each entry in `config.yaml screenshots.order`:
1. Load the assigned template (hero or standard) from `.screenshots/templates/`
2. Find the matching raw screenshot in `.screenshots/raw/`
3. Generate headline text:
   - Invoke `marketing-skills copywriting` for benefit-focused headlines
   - Pass: app name, screen name, app category, target keywords from ASO
4. Run the compositing pipeline (see `references/screenshots-compositing.md`):
   - Resize → device frame → text overlay → background → export
5. Output to `.screenshots/composed/{platform}/{device}/`

## Step 4: Quality Pass

**Validates all composed screenshots and auto-fixes failures.**

1. **Humanize text:**
   - Extract all headline text from composed screenshots (read from compose step output)
   - Run through `premium-core humanize` detection
   - If AI-isms found: regenerate headlines, recompose affected screenshots

2. **Dimension validation:**
   - Run `axiom:screenshot-validator` on all composed PNGs
   - Check against App Store / Play Store required dimensions per device
   - Flag any mismatches

3. **Anti-AI visual check:**
   - Compare all screenshots in the set for visual uniformity
   - Flag if >80% of screenshots have identical layout structure (same text position, same padding, same background treatment)
   - Suggest variation: alternate text position (top/bottom), vary background treatment, use hero layout for first screenshot

4. **ASO keyword coverage:**
   - Check if target keywords (from init step) appear in at least 3 screenshot headlines
   - If coverage is low, suggest headline revisions

5. **Auto-fix:** For any failures, regenerate the affected screenshots by re-running Step 3 with corrected inputs. Do not require user intervention unless the failure is ambiguous.

## Step 5: Metadata Sync

**Generates store listing text in fastlane format.**

1. **Description:**
   - Invoke `marketing-skills copywriting` with app context
   - Generate benefit-focused app description
   - Run through `premium-core humanize`
   - Write to `.screenshots/metadata/en-US/description.txt`

2. **Keywords:**
   - Pull from `app-store-optimization` keyword research (from init step)
   - Write to `.screenshots/metadata/en-US/keywords.txt`

3. **What's New:**
   - Read git log since last release tag: `git log $(git describe --tags --abbrev=0 2>/dev/null || echo HEAD~20)..HEAD --oneline`
   - Summarize into user-facing release notes (no commit-style language)
   - Run through humanizer
   - Write to `.screenshots/metadata/en-US/release_notes.txt`

4. **Promotional text:**
   - Generate benefit-focused tagline from marketing-skills
   - Write to `.screenshots/metadata/en-US/promotional_text.txt`

## Step 6: Upload

**Pushes screenshots and metadata to stores.**

1. Show upload summary:
   ```
   Upload Summary:
   - iOS: [N] screenshots across [M] devices → App Store Connect
   - Android: [N] screenshots across [M] devices → Play Console
   - Metadata: description, keywords, release notes, promotional text

   Proceed? (y/n)
   ```

2. Wait for user confirmation. This is the only pause point in the pipeline.

3. **iOS upload:**
   ```bash
   fastlane deliver --screenshots_path .screenshots/composed/ios --metadata_path .screenshots/metadata --skip_binary_upload true --force
   ```

4. **Android upload:**
   ```bash
   fastlane supply --screenshots_path .screenshots/composed/android --metadata_path .screenshots/metadata --skip_upload_apk true
   ```

5. Report results:
   - Success: "Uploaded [N] screenshots + metadata to [store]"
   - Failure: show error, suggest fix (usually auth or missing metadata)
```

- [ ] **Step 2: Verify file was created**

```bash
wc -l plugins/premium-core/references/screenshots.md
# Expected: ~180-200 lines
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/references/screenshots.md
git commit -m "feat(premium-core): add screenshot pipeline orchestration reference

6-step flow: init → capture → compose → quality → metadata → upload.
Marketing-skills driven strategy, Auggie screen discovery, cross-platform
iOS + Android support, single confirmation gate before upload."
```

---

## Task 2: Create Templates Reference

**Files:**
- Create: `plugins/premium-core/references/screenshots-templates.md`

- [ ] **Step 1: Write the templates reference**

Create `plugins/premium-core/references/screenshots-templates.md` with this content:

```markdown
# Screenshot Templates

Defines the config.yaml format, template YAML format, and generation logic for screenshot layouts.

## Config File: `.screenshots/config.yaml`

Generated by Step 1 (Initialize). Edit to customize.

```yaml
app:
  name: "App Name"                    # from Auggie or user input
  category: "health-fitness"          # from Auggie analysis
  bundle_id: "com.example.app"        # from project files

platforms:
  ios:
    devices:
      - "iPhone 16 Pro Max"           # 1320x2868
      - "iPhone 16"                   # 1179x2556
      - "iPad Pro 13-inch"            # 2048x2732
    capture: fastlane-snapshot
    upload: fastlane-deliver
  android:
    devices:
      - "phone"                       # 1290x2796
      - "tablet-7"                    # 1600x2560
      - "tablet-10"                   # 2048x2732
    capture: gradle-screenshot
    upload: fastlane-supply

screenshots:
  count: 6                            # per device
  order:                              # marketing-skills determines order
    - hero: "screen-name"             # first screenshot uses hero template
    - standard: "screen-name"         # remaining use standard template
    - standard: "screen-name"
    - standard: "screen-name"
    - standard: "screen-name"
    - standard: "screen-name"

brand:
  source: design-tokens               # extract from app theme files
  overrides:                          # optional manual overrides
    background: null                  # null = use extracted token
    headline_font: null               # null = use app's display font
    text_color: null                  # null = use extracted token
    logo: ".screenshots/assets/logo.png"

strategy: auto                        # auto | framed | composed | hybrid
language: en
```

### Config Field Reference

| Field | Required | Default | Description |
|---|---|---|---|
| `app.name` | yes | — | Display name for headlines |
| `app.category` | yes | — | App Store category (drives layout strategy) |
| `platforms` | yes | — | At least one of `ios` or `android` |
| `screenshots.count` | no | 6 | Screenshots per device |
| `screenshots.order` | yes | — | Screen names mapped to templates |
| `brand.source` | no | `design-tokens` | `design-tokens` or `manual` |
| `strategy` | no | `auto` | `auto` delegates to marketing-skills |

## Template YAML Format

Each template defines a layout for compositing raw screenshots into final assets.

### Standard Template (`templates/standard.yaml`)

```yaml
layout: device-frame
frame:
  style: minimal                      # minimal | realistic | none
  color: auto                         # auto = derive from background
text:
  position: top                       # top | bottom | overlay
  alignment: center                   # left | center | right
  max_lines: 2
  style:
    font: $brand.headline_font        # resolved from config or tokens
    size: 64pt
    color: $brand.text_color
    weight: bold
background:
  type: solid                         # solid | gradient | image
  value: $brand.background
padding:
  top: 120
  bottom: 80
  sides: 60
```

### Hero Template (`templates/hero.yaml`)

```yaml
layout: composed
frame:
  style: minimal
  color: auto
  scale: 0.75                         # screenshot smaller, more room for text
  offset_y: 100                       # shift screenshot down
text:
  position: top
  alignment: center
  max_lines: 2
  style:
    font: $brand.headline_font
    size: 80pt                        # larger than standard
    color: $brand.text_color
    weight: bold
  subtext:
    enabled: true
    style:
      font: $brand.headline_font
      size: 36pt
      color: $brand.text_color
      weight: regular
      opacity: 0.7
background:
  type: gradient                      # hero gets gradient by default
  value:
    from: $brand.background
    to: $brand.background_secondary
    direction: top-to-bottom
padding:
  top: 160
  bottom: 60
  sides: 80
logo:
  enabled: true
  path: $brand.logo
  position: top-center
  size: 48
  margin_bottom: 24
```

### Template Variable Resolution

Variables prefixed with `$brand.` resolve in this order:
1. `config.yaml brand.overrides` (if not null)
2. Extracted design tokens from the app
3. Sensible defaults:
   - `background`: `#FFFFFF`
   - `text_color`: `#1A1A1A`
   - `headline_font`: system sans-serif (SF Pro / Roboto / Inter)
   - `background_secondary`: 10% darker than background

## Design Token Extraction

### iOS

```bash
# Colors — scan for Color extensions and asset catalogs
grep -rn "static.*Color\|extension.*Color" --include="*.swift" | head -20
find . -name "*.colorset" -path "*/Assets.xcassets/*"

# Fonts — scan for Font extensions and Info.plist font entries
grep -rn "static.*Font\|\.custom(" --include="*.swift" | head -20
grep -rn "UIAppFonts" --include="*.plist"
```

Map to template variables:
- Primary brand color → `$brand.background` (if light) or `$brand.text_color` (if dark)
- Display/title font → `$brand.headline_font`
- Text color → `$brand.text_color`

### Android

```bash
# Colors — scan Theme.kt, Color.kt, colors.xml
grep -rn "val.*Color\|fun.*Color" --include="*.kt" | head -20
find . -name "colors.xml" | head -5

# Fonts — scan Type.kt, font resources
grep -rn "FontFamily\|fontFamily" --include="*.kt" | head -20
find . -name "*.ttf" -o -name "*.otf" | head -10
```

Map to template variables:
- `md_theme_light_background` or `surface` → `$brand.background`
- `md_theme_light_onBackground` or `onSurface` → `$brand.text_color`
- Display font family → `$brand.headline_font`

### Fallback

If token extraction finds nothing usable:
- Log warning: "Could not extract design tokens — using defaults. Add brand overrides to .screenshots/config.yaml"
- Use defaults: white background, dark text, system sans-serif
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/screenshots-templates.md
git commit -m "feat(premium-core): add screenshot templates reference

Config.yaml format, standard and hero template YAML definitions,
template variable resolution, and design token extraction for
iOS (Color/Font extensions) and Android (Theme.kt, colors.xml)."
```

---

## Task 3: Create Compositing Reference

**Files:**
- Create: `plugins/premium-core/references/screenshots-compositing.md`

- [ ] **Step 1: Write the compositing reference**

Create `plugins/premium-core/references/screenshots-compositing.md` with this content:

```markdown
# Screenshot Compositing

ImageMagick-based compositing pipeline for turning raw screenshots into store-ready assets.

## Tool Detection

```bash
# ImageMagick 7 (preferred)
if command -v magick >/dev/null 2>&1; then
  IM="magick"
# ImageMagick 6 fallback
elif command -v convert >/dev/null 2>&1; then
  IM="convert"
else
  echo "ERROR: ImageMagick not found. Install: brew install imagemagick"
  exit 1
fi

# Optional: easy-frame for device bezels
EASY_FRAME=$(command -v easy-frame 2>/dev/null)
```

## Per-Screenshot Pipeline

For each screenshot defined in `config.yaml screenshots.order`:

### 1. Resize Raw Screenshot

```bash
$IM raw.png -resize ${CANVAS_WIDTH}x${CANVAS_HEIGHT}^ \
  -gravity center -extent ${CANVAS_WIDTH}x${CANVAS_HEIGHT} \
  resized.png
```

Canvas dimensions come from the device specification:
| Device | Width | Height |
|---|---|---|
| iPhone 16 Pro Max | 1320 | 2868 |
| iPhone 16 | 1179 | 2556 |
| iPad Pro 13" | 2048 | 2732 |
| Android phone | 1290 | 2796 |
| Android tablet 7" | 1600 | 2560 |
| Android tablet 10" | 2048 | 2732 |

### 2. Apply Device Frame

**With easy-frame (preferred):**
```bash
easy-frame --device "$DEVICE_NAME" --screenshot resized.png --output framed.png
```

**With ImageMagick (fallback):**
```bash
# Using a transparent device bezel overlay
$IM resized.png \
  -resize ${INNER_WIDTH}x${INNER_HEIGHT} \
  frame-overlay.png \
  -gravity center -composite \
  framed.png
```

**With no frame (`frame.style: none`):**
```bash
# Round corners only
$IM resized.png \
  \( +clone -alpha extract \
     -draw "fill black rectangle 0,0 ${WIDTH},${HEIGHT} fill white roundrectangle 0,0 ${WIDTH},${HEIGHT} 40,40" \
     -alpha off \) \
  -compose CopyOpacity -composite \
  framed.png
```

### 3. Generate Text Overlay

```bash
# Headline text
$IM -size ${TEXT_WIDTH}x \
  -font "$FONT_PATH" \
  -pointsize $FONT_SIZE \
  -fill "$TEXT_COLOR" \
  -gravity center \
  caption:"$HEADLINE_TEXT" \
  text-overlay.png
```

For hero templates with subtext:
```bash
# Subtext (smaller, lighter)
$IM -size ${TEXT_WIDTH}x \
  -font "$FONT_PATH" \
  -pointsize $SUBTEXT_SIZE \
  -fill "$TEXT_COLOR" \
  -gravity center \
  -define png:color-type=6 \
  caption:"$SUBTEXT" \
  subtext-overlay.png
```

### 4. Compose Final Image

**Solid background:**
```bash
$IM -size ${CANVAS_WIDTH}x${CANVAS_HEIGHT} \
  xc:"$BG_COLOR" \
  text-overlay.png -gravity north -geometry +0+${PAD_TOP} -composite \
  framed.png -gravity south -geometry +0+${PAD_BOTTOM} -composite \
  final.png
```

**Gradient background:**
```bash
$IM -size ${CANVAS_WIDTH}x${CANVAS_HEIGHT} \
  gradient:"${BG_FROM}-${BG_TO}" \
  text-overlay.png -gravity north -geometry +0+${PAD_TOP} -composite \
  framed.png -gravity south -geometry +0+${PAD_BOTTOM} -composite \
  final.png
```

**With logo (hero template):**
```bash
$IM -size ${CANVAS_WIDTH}x${CANVAS_HEIGHT} \
  gradient:"${BG_FROM}-${BG_TO}" \
  logo.png -gravity north -geometry +0+${LOGO_MARGIN} -composite \
  text-overlay.png -gravity north -geometry +0+${TEXT_TOP} -composite \
  subtext-overlay.png -gravity north -geometry +0+${SUBTEXT_TOP} -composite \
  framed.png -gravity south -geometry +0+${PAD_BOTTOM} -composite \
  final.png
```

## Error Recovery

| Error | Recovery |
|---|---|
| Raw screenshot missing | Skip this screenshot, warn, continue pipeline |
| ImageMagick fails on compose | Log full command + stderr, suggest manual review |
| Font file not found | Fall back to system font: `-font Helvetica` (macOS) or `-font DejaVu-Sans` (Linux) |
| Device frame asset missing | Compose without frame (rounded corners only), warn |
| Output dimensions wrong | Re-run resize step with corrected dimensions |

## Output Structure

```
.screenshots/composed/
├── ios/
│   ├── iPhone 16 Pro Max/
│   │   ├── 01-hero-main-dashboard.png
│   │   ├── 02-meditation-timer.png
│   │   └── ...
│   ├── iPhone 16/
│   │   └── ...
│   └── iPad Pro 13-inch/
│       └── ...
└── android/
    ├── phone/
    │   └── ...
    ├── tablet-7/
    │   └── ...
    └── tablet-10/
        └── ...
```

File naming convention: `{order}-{template}-{screen-name}.png` — numbered for store ordering, template for debugging, screen name for identification.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-core/references/screenshots-compositing.md
git commit -m "feat(premium-core): add screenshot compositing reference

ImageMagick pipeline: resize → device frame → text overlay → background
compose. Supports solid/gradient backgrounds, hero/standard layouts,
optional easy-frame bezels, and per-device dimension tables."
```

---

## Task 4: Create iOS Capture Reference

**Files:**
- Create: `plugins/premium-ios/references/screenshots-capture.md`

- [ ] **Step 1: Write the iOS capture reference**

Create `plugins/premium-ios/references/screenshots-capture.md` with this content:

```markdown
# iOS Screenshot Capture

Platform-specific capture and upload for iOS using fastlane snapshot and deliver.

## Capture: fastlane snapshot

### Check for Existing Tests

```bash
find . -name "*.swift" -path "*/ScreenshotTests/*" -o -name "*Screenshots*.swift" | head -5
```

If screenshot tests exist, skip generation and run them directly.

### Generate Screenshot Tests

If no tests exist, generate them using Auggie:

```
codebase-retrieval({
  information_request: "List all SwiftUI views that represent main user-facing screens. Include the view name, file path, and a brief description of what the screen shows. Exclude sheets, alerts, and partial views.",
  directory_path: "<project root>"
})
```

Create a new UI test target (if needed) and test file:

```swift
// ScreenshotTests/ScreenshotTests.swift
import XCTest

final class ScreenshotTests: XCTestCase {
    let app = XCUIApplication()

    override func setUpWithError() throws {
        continueAfterFailure = false
        setupSnapshot(app)
        app.launch()
    }

    // One function per screen from config.yaml screenshots.order
    func testMainDashboard() {
        // Navigate to the screen if needed
        // app.tabBars.buttons["Home"].tap()
        snapshot("main-dashboard")
    }

    func testMeditationTimer() {
        // Navigate to meditation tab
        // app.tabBars.buttons["Meditate"].tap()
        snapshot("meditation-timer")
    }

    // ... one per screen in config.yaml
}
```

Navigation logic is generated based on Auggie's analysis of the app's navigation structure.

### Configure Snapfile

Generate `fastlane/Snapfile` from `config.yaml`:

```ruby
# fastlane/Snapfile
devices([
  "iPhone 16 Pro Max",
  "iPhone 16",
  "iPad Pro (13-inch) (M4)"
])

languages(["en-US"])

scheme("ScreenshotTests")  # or the app's UI test scheme

output_directory(".screenshots/raw/ios")

clear_previous_screenshots(true)

# Override status bar for clean screenshots
override_status_bar(true)
```

### Run Capture

```bash
fastlane snapshot
```

Output: raw PNGs in `.screenshots/raw/ios/{device}/` organized by device.

## Upload: fastlane deliver

### Prerequisites

- App Store Connect API key or session cookie
- Valid app record in App Store Connect

### Upload Screenshots + Metadata

```bash
fastlane deliver \
  --screenshots_path .screenshots/composed/ios \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

The `--force` flag skips the HTML preview. Remove it if you want to review in browser before submitting.

### Upload Metadata Only (no screenshots)

```bash
fastlane deliver \
  --skip_screenshots true \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

### Troubleshooting

| Issue | Fix |
|---|---|
| "No Apple ID found" | Run `fastlane deliver init` or set `FASTLANE_USER` env var |
| "Could not find app" | Verify `bundle_id` in config.yaml matches App Store Connect |
| Screenshot dimension rejected | Check against Apple's required sizes — see compositing reference |
| "Session expired" | Run `fastlane spaceauth` to refresh session, or use API key |
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-ios/references/screenshots-capture.md
git commit -m "feat(premium-ios): add screenshot capture reference

XCUITest screenshot generation with Auggie screen discovery, Snapfile
configuration, fastlane snapshot execution, and fastlane deliver upload
with troubleshooting guide."
```

---

## Task 5: Create Android Capture Reference

**Files:**
- Create: `plugins/premium-android/references/screenshots-capture.md`

- [ ] **Step 1: Write the Android capture reference**

Create `plugins/premium-android/references/screenshots-capture.md` with this content:

```markdown
# Android Screenshot Capture

Platform-specific capture and upload for Android using Compose screenshot tests and fastlane supply.

## Capture: Compose Screenshot Tests

### Check for Existing Tests

```bash
find . -name "*Screenshot*.kt" -path "*/test/*" -o -name "*Screenshot*.kt" -path "*/androidTest/*" | head -5
```

If screenshot tests exist, skip generation and run them directly.

### Generate Screenshot Tests

If no tests exist, generate them using Auggie:

```
codebase-retrieval({
  information_request: "List all Composable functions that represent main user-facing screens. Include the function name, file path, and a brief description. Exclude dialogs, bottom sheets, and partial composables.",
  directory_path: "<project root>"
})
```

Create screenshot tests using the Compose Screenshot Testing library or Roborazzi:

```kotlin
// app/src/test/kotlin/screenshots/ScreenshotTests.kt
package com.example.app.screenshots

import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.captureToImage
import org.junit.Rule
import org.junit.Test
import java.io.File

class ScreenshotTests {
    @get:Rule
    val composeTestRule = createComposeRule()

    private fun captureScreenshot(name: String, content: @Composable () -> Unit) {
        composeTestRule.setContent {
            AppTheme { content() }
        }
        composeTestRule.onRoot()
            .captureToImage()
            .asAndroidBitmap()
            .let { bitmap ->
                val file = File(".screenshots/raw/android/phone/$name.png")
                file.parentFile?.mkdirs()
                file.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
    }

    @Test
    fun screenshotMainDashboard() {
        captureScreenshot("main-dashboard") {
            MainDashboardScreen(/* preview state */)
        }
    }

    @Test
    fun screenshotMeditationTimer() {
        captureScreenshot("meditation-timer") {
            MeditationTimerScreen(/* preview state */)
        }
    }

    // ... one per screen in config.yaml
}
```

### Alternative: Gradle Screenshot Test (AGP 8.5+)

If the project uses Android Gradle Plugin 8.5+, use the built-in screenshot testing:

```kotlin
// app/src/screenshotTest/kotlin/ScreenshotTests.kt
@Preview(device = Devices.PIXEL_8_PRO)
@Composable
fun MainDashboardScreenshot() {
    AppTheme {
        MainDashboardScreen(/* preview state */)
    }
}
```

```bash
./gradlew updateScreenshotTest    # generate reference images
./gradlew screenshotTest           # compare against references
```

### Run Capture

```bash
# Compose test approach
./gradlew testDebugUnitTest --tests "*.screenshots.*"

# AGP screenshot test approach
./gradlew updateScreenshotTest
```

Output: raw PNGs in `.screenshots/raw/android/phone/`.

## Upload: fastlane supply

### Prerequisites

- Google Play service account JSON key
- Valid app listing in Google Play Console

### Upload Screenshots + Metadata

```bash
fastlane supply \
  --screenshots_path .screenshots/composed/android \
  --metadata_path .screenshots/metadata \
  --skip_upload_apk true \
  --skip_upload_aab true
```

### Troubleshooting

| Issue | Fix |
|---|---|
| "Service account not found" | Set `SUPPLY_JSON_KEY` env var or `json_key` in Supplyfile |
| "Package not found" | Verify `bundle_id` in config.yaml matches Play Console |
| Screenshot rejected | Check Play Store dimension requirements — phone: min 320px, max 3840px |
| "Unauthorized" | Verify service account has "Release manager" role in Play Console |
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-android/references/screenshots-capture.md
git commit -m "feat(premium-android): add screenshot capture reference

Compose screenshot test generation with Auggie, AGP screenshot test
alternative, Gradle execution, and fastlane supply upload with
troubleshooting guide."
```

---

## Task 6: Add screenshots Sub-Command to Router

**Files:**
- Modify: `plugins/premium-core/skills/premium-core/SKILL.md`

- [ ] **Step 1: Read the current router**

```bash
cat plugins/premium-core/skills/premium-core/SKILL.md
```

- [ ] **Step 2: Add screenshots row to sub-commands table**

Find the `### Sub-commands` table. Add this row after the `setup-automation` row:

```markdown
| screenshots | `${CLAUDE_PLUGIN_ROOT}/references/screenshots.md` | Screenshot pipeline — capture, compose, quality-check, metadata sync, upload |
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/skills/premium-core/SKILL.md
git commit -m "feat(premium-core): add screenshots sub-command to router

New sub-command: /premium-core screenshots — loads screenshots.md
orchestration reference for the full capture-to-upload pipeline."
```

---

## Task 7: Add Screenshots to Audit Checklist

**Files:**
- Modify: `plugins/premium-core/references/audit-checklist.md`

- [ ] **Step 1: Read the current checklist**

```bash
cat plugins/premium-core/references/audit-checklist.md
```

- [ ] **Step 2: Add Screenshots section**

Before the `## Research Comparison` section (at the end of the file), insert:

```markdown
## Screenshots

| Check | How to Verify | Pass Criteria |
|-------|--------------|---------------|
| Screenshot dimensions | Validate against store requirements per device | All screenshots match required dimensions |
| No placeholder text | Scan for "Lorem ipsum", "TODO", "placeholder" in composed images | Zero placeholder text detected |
| No debug indicators | Scan for status bar anomalies, debug banners | Clean status bars, no debug UI |
| Brand consistency | Compare screenshot colors/fonts against design tokens | Screenshots use app's actual brand, not defaults |
| ASO keyword coverage | Check headlines against target keywords | ≥3 screenshots contain target keywords |
| Anti-AI visual variety | Compare layout variation across screenshot set | <80% identical layout structure |
| Headline quality | Run headlines through humanizer | Zero AI-isms in screenshot text |
| Metadata completeness | Check .screenshots/metadata/ for all required files | description, keywords, release_notes, promotional_text all present |
```

- [ ] **Step 3: Commit**

```bash
git add plugins/premium-core/references/audit-checklist.md
git commit -m "feat(premium-core): add Screenshots to audit checklist

8 checks: dimensions, placeholder text, debug indicators, brand
consistency, ASO keywords, anti-AI variety, headline quality,
metadata completeness."
```

---

## Task 8: Bump Versions and Update Marketplace

**Files:**
- Modify: `plugins/premium-core/.claude-plugin/plugin.json`
- Modify: `plugins/premium-ios/.claude-plugin/plugin.json`
- Modify: `plugins/premium-android/.claude-plugin/plugin.json`
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Read current versions**

```bash
grep '"version"' plugins/premium-core/.claude-plugin/plugin.json plugins/premium-ios/.claude-plugin/plugin.json plugins/premium-android/.claude-plugin/plugin.json
```

- [ ] **Step 2: Bump versions**

| Plugin | Current | New | Reason |
|---|---|---|---|
| premium-core | 2.2.0 | 2.3.0 | Minor — new screenshots sub-command |
| premium-ios | 4.2.1 | 4.3.0 | Minor — new screenshots-capture reference |
| premium-android | 2.8.1 | 2.9.0 | Minor — new screenshots-capture reference |

Update each `plugin.json`:
```bash
# Use sed or Edit tool to change version strings
```

- [ ] **Step 3: Sync marketplace.json**

Update the `premium-core`, `premium-ios`, and `premium-android` entries in `.claude-plugin/marketplace.json` to match the new versions.

Add `"screenshots"` to `premium-core`'s keywords array.

- [ ] **Step 4: Commit**

```bash
git add plugins/premium-core/.claude-plugin/plugin.json plugins/premium-ios/.claude-plugin/plugin.json plugins/premium-android/.claude-plugin/plugin.json .claude-plugin/marketplace.json
git commit -m "chore: bump premium-core 2.3.0, premium-ios 4.3.0, premium-android 2.9.0

Minor version bumps for screenshot pipeline feature. Add screenshots
keyword to premium-core marketplace entry."
```

---

## Self-Review

### Spec Coverage

| Spec Section | Task |
|---|---|
| Skill Location (premium-core sub-command) | Task 6 |
| App Repo Structure (.screenshots/) | Task 1 (Step 1 init creates structure) |
| Cross-Plugin Dependencies | Task 1 (references marketing-skills, humanizer, Auggie, validator) |
| Config Format (config.yaml) | Task 2 |
| Template YAML Format | Task 2 |
| Template Generation Logic | Task 2 (design token extraction) |
| Step 1: Initialize | Task 1 |
| Step 2: Capture (iOS) | Task 4 |
| Step 2: Capture (Android) | Task 5 |
| Step 3: Compose | Task 3 |
| Step 4: Quality Pass | Task 1 (Step 4 section) |
| Step 5: Metadata Sync | Task 1 (Step 5 section) |
| Step 6: Upload | Task 1 (Step 6) + Task 4 (deliver) + Task 5 (supply) |
| Error Handling | Task 3 (compositing errors) + Task 4/5 (upload errors) |
| Tool Dependencies | Task 1 (prerequisites) + Task 3 (tool detection) |
| Audit Checklist | Task 7 |
| Version Bumps | Task 8 |
| Localization (v2) | Noted in spec as future — architecture supports it, no task needed |

### Placeholder Scan

No TBDs, TODOs, or "implement later" found. All content blocks are complete.

### Name Consistency

- `screenshots.md` referenced consistently across router, spec, and orchestration
- `screenshots-templates.md`, `screenshots-compositing.md` — consistent naming
- `screenshots-capture.md` — same name in both iOS and Android
- Config path `.screenshots/` — consistent everywhere
- Template variables `$brand.*` — consistent between templates and extraction
