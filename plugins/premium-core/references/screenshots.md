# Screenshot Pipeline

Automates the full App Store / Play Store screenshot lifecycle. Run `/premium-core screenshots` for the complete pipeline, or pass a step name to run individually.

## Prerequisites

Check for required tools before running:
- ImageMagick: `command -v magick` or `command -v convert` — install with `brew install imagemagick`
- Fastlane: `command -v fastlane` — install with `gem install fastlane`
- Optional: easy-frame for device bezels (github.com/alschmut/EasyFrameCommand)
  - Install: `git clone https://github.com/alschmut/EasyFrameCommand.git ~/.easy-frame`
  - Build: `cd ~/.easy-frame && swift build -c release && cp .build/release/easy-frame /usr/local/bin/`
  - Or run directly: `cd ~/.easy-frame && swift run easy-frame <path>`

Fail fast with install instructions if required tools missing.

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

Run once per project, or when screenshot strategy needs refresh.

1. Detect platforms from project structure:
   - iOS: presence of `*.xcodeproj`, `*.xcworkspace`, `Package.swift`, or `Tuist/`
   - Android: presence of `build.gradle`, `build.gradle.kts`, or `settings.gradle`

2. Query Auggie for app context:
   - App category, main user-facing screens, existing screenshot/UI tests
   - Use `codebase-retrieval` MCP if available, `auggie --print` CLI as fallback

3. Consult marketing-skills for screenshot strategy:
   - Invoke `app-store-optimization` skill for keyword research
   - Invoke `copywriting` skill for headline strategy
   - Determine: screenshot count, screen selection, order, layout style

4. Extract design tokens:
   - iOS: scan for `Color` extensions, `Font` extensions, asset catalogs
   - Android: scan `Theme.kt`, `Color.kt`, `Type.kt`, `colors.xml`
   - See `references/screenshots-templates.md` for extraction details

5. Generate `.screenshots/config.yaml` — see `references/screenshots-templates.md` for format

6. Generate templates from design tokens — write to `.screenshots/templates/`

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

Generates raw screenshots from the running app.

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
4. Run `./gradlew screenshotTest` or `./gradlew updateScreenshotTest`
5. Move output to `.screenshots/raw/android/`

## Step 3: Compose

Applies templates to raw screenshots — device frames, text, backgrounds.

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

Validates all composed screenshots and auto-fixes failures.

1. **Humanize text:**
   - Extract all headline text from composed screenshots
   - Run through `premium-core humanize` detection
   - If AI-isms found: regenerate headlines, recompose affected screenshots

2. **Dimension validation:**
   - Run `axiom:screenshot-validator` on all composed PNGs
   - Check against App Store / Play Store required dimensions per device

3. **Anti-AI visual check:**
   - Compare all screenshots in the set for visual uniformity
   - Flag if >80% have identical layout structure
   - Suggest variation: alternate text position, vary background treatment

4. **ASO keyword coverage:**
   - Check if target keywords appear in at least 3 screenshot headlines
   - If coverage low, suggest headline revisions

5. **Auto-fix:** Regenerate any failing screenshots by re-running Step 3 with corrected inputs.

## Step 5: Metadata Sync

Generates store listing text in fastlane format.

1. **Description:** `marketing-skills copywriting` → humanize → `.screenshots/metadata/en-US/description.txt`
2. **Keywords:** from `app-store-optimization` → `.screenshots/metadata/en-US/keywords.txt`
3. **What's New:** from git log since last tag → summarize → humanize → `.screenshots/metadata/en-US/release_notes.txt`
4. **Promotional text:** benefit-focused tagline → `.screenshots/metadata/en-US/promotional_text.txt`

## Step 6: Upload

Pushes screenshots and metadata to stores.

1. Show upload summary (platforms, screenshot count, metadata files)
2. Wait for user confirmation — this is the only pause point in the pipeline
3. iOS: `fastlane deliver --screenshots_path .screenshots/composed/ios --metadata_path .screenshots/metadata --skip_binary_upload true --force`
4. Android: `fastlane supply --screenshots_path .screenshots/composed/android --metadata_path .screenshots/metadata --skip_upload_apk true`
5. Report results (success/failure per asset)

## Commit

```bash
git add plugins/premium-core/references/screenshots.md
git commit -m "feat(premium-core): add screenshot pipeline orchestration reference

6-step flow: init → capture → compose → quality → metadata → upload.
Marketing-skills driven strategy, Auggie screen discovery, cross-platform
iOS + Android support, single confirmation gate before upload."
```
