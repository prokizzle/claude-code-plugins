# Screenshot Pipeline

Automates the full App Store / Play Store screenshot lifecycle. Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode) for the complete pipeline, or pass a step name to run individually.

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
| init | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `init` step) | First-run setup — generate config, templates, detect screens |
| capture | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `capture` step) | Run screenshot tests, output raw PNGs |
| compose | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `compose` step) | Apply templates — frames, text, backgrounds |
| quality | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `quality` step) | Humanize text, validate dimensions, ASO check |
| metadata | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `metadata` step) | Generate store listing text |
| upload | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode, `upload` step) | Push to App Store Connect / Play Console |
| (none) | `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (screenshots mode) | Run all 6 steps in sequence |

## Step 1: Initialize

Run once per project, or when screenshot strategy needs refresh.

1. Detect platforms from project structure:
   - iOS: presence of `*.xcodeproj`, `*.xcworkspace`, `Package.swift`, or `Tuist/`
   - watchOS: iOS project detected + any target with `WKExtension` or `watchkitapp` entitlement, or `*.watchkitapp` bundle
   - tvOS: iOS project detected + any target with deployment target `appletvos`, or `TVTopShelfExtension`
   - Android: presence of `build.gradle`, `build.gradle.kts`, or `settings.gradle`
   - Capture only platforms that have screenshot-eligible targets (require App Store listing)

2. Query Auggie for app context:
   - App category, main user-facing screens, existing screenshot/UI tests
   - Use `codebase-retrieval` MCP if available, `auggie --print` CLI as fallback

3. Consult marketing-skills for screenshot strategy:
   - Invoke `npx skills use coreyhaines31/marketingskills@app-store-optimization` for keyword research
   - Invoke `npx skills use coreyhaines31/marketingskills@copywriting` for headline strategy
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
   ├── raw/              (add to .gitignore)
   │   ├── ios/
   │   ├── watch/
   │   ├── tvos/
   │   └── android/
   ├── composed/
   │   ├── ios/
   │   ├── watch/
   │   ├── tvos/
   │   └── android/
   └── metadata/
       ├── en-US/
       ├── watch/en-US/   (watch-specific overrides)
       └── apple_tv/en-US/ (tvOS-specific overrides)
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

### watchOS Capture

Read `premium-watch/references/screenshots-capture.md` and follow its instructions:
1. Check for existing watch screenshot tests (separate target from iOS)
2. If missing, generate `WatchScreenshotTests.swift` targeting the Watch App scheme
3. Configure `Snapfile` for all 4 watch sizes (40mm, 44mm, 45mm, 49mm)
4. Run `fastlane snapshot`
5. Move output to `.screenshots/raw/watch/`

### tvOS Capture

Read `premium-tvos/references/screenshots-capture.md` and follow its instructions:
1. Check for existing tvOS screenshot tests
2. If missing, generate `TVScreenshotTests.swift` using `XCUIRemote` for navigation
3. Configure `Snapfile` for Apple TV 4K simulator
4. Run `fastlane snapshot`
5. Move output to `.screenshots/raw/tvos/`

## Step 3: Compose

Applies templates to raw screenshots — device frames, text, backgrounds.

Read `references/screenshots-compositing.md` for the full compositing pipeline.

For each entry in `config.yaml screenshots.order`:
1. Load the assigned template (hero or standard) from `.screenshots/templates/`
2. Find the matching raw screenshot in `.screenshots/raw/`
3. Generate headline text:
   - Invoke `npx skills use coreyhaines31/marketingskills@copywriting` for benefit-focused headlines
   - Pass: app name, screen name, app category, target keywords from ASO
4. Run the compositing pipeline (see `references/screenshots-compositing.md`):
   - Resize → device frame → text overlay → background → export
5. Output to `.screenshots/composed/{platform}/{device}/`

## Step 4: Quality Pass

Validates all composed screenshots and auto-fixes failures.

1. **Humanize text:**
   - Extract all headline text from composed screenshots
   - Run through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) detection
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

Generates store listing text in fastlane format. Every user-facing text field passes through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode) before writing to disk.

### 5a. App Store Description

1. Invoke `npx skills use coreyhaines31/marketingskills@copywriting` with: app name, category, top 3 keywords, key features from Auggie
2. Structure as: hook sentence → benefit list → social proof / credibility → CTA
3. **Run through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)** — detect and fix AI-isms across all 11 categories
4. Write to `.screenshots/metadata/en-US/description.txt`
5. Humanize pass must resolve all HIGH/CRITICAL findings before saving. Re-run if issues remain.

### 5b. Keywords

1. Pull from `npx skills use coreyhaines31/marketingskills@app-store-optimization` output (already generated in Step 1)
2. Format: comma-separated, max 100 characters total (iOS), max 80 chars per tag (Android)
3. No humanize needed — keywords are indexing tokens, not prose
4. Write to `.screenshots/metadata/en-US/keywords.txt`

### 5c. What's New / Release Notes

1. Run `git log --oneline [last-tag]...HEAD` to extract commits since last release
2. Filter to user-facing changes: `feat`, `fix`, `perf` — exclude `chore`, `refactor`, `ci`, `docs`
3. Summarize each commit as a plain benefit statement ("Fixed a crash when...", "Added support for...")
4. **Run through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)** — strip changelog tone, bullet-list robotic phrasing, passive voice
5. Tone target: conversational, direct, written like a developer updating their users personally
6. Write to `.screenshots/metadata/en-US/release_notes.txt`

### 5d. Promotional Text (iOS only)

1. Invoke `npx skills use coreyhaines31/marketingskills@copywriting` for a single-line benefit tagline (max 170 chars)
2. Must not repeat the app name; must focus on the core value proposition
3. **Run through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)** — promotional text fails hardest on buzzwords and vague superlatives
4. Key humanize checks: no "seamless", "effortless", "powerful", "revolutionize", "game-changing"
5. Write to `.screenshots/metadata/en-US/promotional_text.txt`

### 5e. TestFlight What to Test

1. Extract the same `feat` and `fix` commits used for What's New
2. Add any known edge cases, new flows, or areas of regression risk from commit messages / PR bodies
3. Frame as: "In this build: [what changed]. Please test: [specific flows to exercise]."
4. **Run through `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)** — strip bullet-list AI structure, make it sound like a dev wrote it in Slack
5. Tone target: brief, direct, developer-to-tester. Not formal. Not a spec.
6. Write to `.screenshots/metadata/en-US/review_information.txt` (used by `fastlane deliver` as test notes)

### Humanize Quality Gate

After generating all fields, run a final audit:
- Re-read all 5 files in sequence
- Flag any field that still reads as AI-generated (generic, hedged, imprecise)
- Do not proceed to Step 6 until all fields pass the human voice check

## Step 6: Upload

Pushes screenshots and metadata to stores.

1. Show upload summary (platforms, screenshot count, metadata files)
2. Wait for user confirmation — this is the only pause point in the pipeline
3. iOS: `fastlane deliver --screenshots_path .screenshots/composed/ios --metadata_path .screenshots/metadata --skip_binary_upload true --force`
4. watchOS: `fastlane deliver --screenshots_path .screenshots/composed/watch --metadata_path .screenshots/metadata --skip_binary_upload true --force`
5. tvOS: `fastlane deliver --screenshots_path .screenshots/composed/tvos --metadata_path .screenshots/metadata --skip_binary_upload true --force`
6. Android: `fastlane supply --screenshots_path .screenshots/composed/android --metadata_path .screenshots/metadata --skip_upload_apk true`
5. Report results (success/failure per asset)

## Commit

```bash
git add plugins/premium-core/references/screenshots.md
git commit -m "feat(premium-core): add screenshot pipeline orchestration reference

6-step flow: init → capture → compose → quality → metadata → upload.
Marketing-skills driven strategy, Auggie screen discovery, cross-platform
iOS + Android support, single confirmation gate before upload."
```
