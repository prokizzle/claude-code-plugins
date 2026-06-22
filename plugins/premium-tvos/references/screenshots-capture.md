# tvOS Screenshot Capture and Upload

Reference for generating App Store screenshots for Apple TV apps using fastlane snapshot and uploading with fastlane deliver.

---

## Required Sizes

App Store Connect requires:

| Format | Resolution |
|---|---|
| Full HD | 1920×1080 |
| 4K (optional) | 3840×2160 |

All tvOS screenshots are landscape. Submit 1920×1080 at minimum; 4K is recommended if your app supports it.

---

## 1. Capture with fastlane snapshot

### tvOS Simulator Difference

tvOS has no touch interface. Navigation in XCUITest uses the Siri Remote simulation — swipe and select via `XCUIRemote`:

```swift
let remote = XCUIRemote.shared
remote.press(.right)  // D-pad right
remote.press(.select) // Click/select
```

### Check for Existing Screenshot Tests

```bash
find . -name "*.swift" \
  -path "*/TVScreenshots/*" \
  -o -name "*TVScreenshot*.swift"
```

### Discover Screens with Auggie

Query `codebase-retrieval`:
```
List all SwiftUI or UIKit views that represent main user-facing screens in the tvOS target
```

tvOS screenshots should emphasize full-screen cinematic moments — content browsing, hero art, playback state.

### Example TVScreenshotTests.swift

```swift
import XCTest

final class TVScreenshotTests: XCTestCase {

    let remote = XCUIRemote.shared

    override func setUpWithError() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        setupSnapshot(app)
        app.launch()
    }

    func testHomeScreenshot() {
        snapshot("01_Home")
    }

    func testContentBrowserScreenshot() {
        // Navigate to content browser using remote
        remote.press(.right)
        remote.press(.select)
        snapshot("02_ContentBrowser")
    }

    func testDetailScreenshot() {
        // Navigate to a detail view
        remote.press(.select)
        snapshot("03_Detail")
    }

    func testPlaybackScreenshot() {
        // If app has video playback, capture the player UI
        // Use mock/stub data to show a paused state
        snapshot("04_Playback")
    }
}
```

### Snapfile Configuration

```ruby
# tvOS simulators — snapshot uses Apple TV simulators
devices([
  "Apple TV 4K (3rd generation)"
])

languages(["en-US"])

# The tvOS screenshot scheme
scheme("YourTVAppScreenshots")

output_directory(".screenshots/raw/tvos")
clear_previous_screenshots(true)

# tvOS-specific: disable status bar override (not supported on tvOS)
# override_status_bar is iOS-only; omit for tvOS
```

### tvOS-Specific Scheme Setup

Create a UI Testing Bundle target in Xcode that targets the **Apple TV** scheme:
- File → New Target → UI Testing Bundle
- Set "Target to be Tested" to your tvOS app target
- Scheme must be set to run on an Apple TV simulator

### Run Snapshot

```bash
fastlane snapshot
```

Screenshots land in `.screenshots/raw/tvos/{device}/{language}/`.

---

## 2. Compositing Notes for tvOS

tvOS screenshots are full-screen landscape — compositing is simpler than iOS:

- **No device bezels** — Apple TV has no physical device to frame
- **No device frame needed** — tvOS screenshots are submitted as raw 1920×1080 images
- **Text overlays**: place in lower third or as full-bleed overlay with the app UI visible behind
- **Safe zone**: keep important content within the inner 90% of the frame — TVs may overscan
- **Background**: the app UI itself should be the background; avoid adding external backgrounds unless adding a brand gradient behind a device mockup

For compositing commands, see `premium-core/references/screenshots-compositing.md`. Set output dimensions to 1920×1080 (or 3840×2160 for 4K).

---

## 3. Upload with fastlane deliver

```bash
fastlane deliver \
  --screenshots_path .screenshots/composed/tvos \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

### Metadata Notes for tvOS

tvOS listings support:
- Description
- What's New
- Keywords (separate from iOS — different search index)
- **No promotional text** (iOS-only field)
- **No subtitle** (iOS-only field)

Generate tvOS-specific keywords using `npx skills use coreyhaines31/marketingskills@app-store-optimization` with tvOS context — TV app discovery patterns differ from mobile (users browse by genre/category more than search keywords).

### Metadata Directory Layout for tvOS

```
.screenshots/metadata/
├── en-US/
│   ├── description.txt
│   ├── keywords.txt
│   └── release_notes.txt
└── apple_tv/
    └── en-US/
        ├── keywords.txt          (tvOS-specific keywords)
        └── release_notes.txt     (tvOS-specific What's New, if different)
```

When `fastlane deliver` finds platform-specific subdirectories, it uses those in preference to the top-level files for the matching platform.

---

## 4. Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `XCUIRemote not available` | Targeting wrong simulator | Ensure the scheme targets Apple TV simulator, not iPhone |
| `No Apple TV simulator found` | Simulator not installed | Xcode → Window → Devices and Simulators → add Apple TV 4K |
| `override_status_bar not supported` | tvOS limitation | Remove `override_status_bar(true)` from Snapfile |
| `Screenshots wrong resolution` | Simulator render scale | Set simulator to 100% scale; Xcode → Hardware → Scale → Full Size |
| `Remote press has no effect` | Focus engine not ready | Add a short `sleep(1)` after launch before first remote interaction |
