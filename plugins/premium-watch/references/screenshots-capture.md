# watchOS Screenshot Capture and Upload

Reference for generating App Store screenshots for Apple Watch apps using fastlane snapshot and uploading with fastlane deliver.

---

## Required Sizes

App Store Connect requires screenshots for all Apple Watch sizes your app supports:

| Model | Resolution | Simulator |
|---|---|---|
| 40mm | 394×324 | Apple Watch Series 6 - 40mm |
| 44mm | 448×368 | Apple Watch Series 6 - 44mm |
| 45mm | 484×396 | Apple Watch Series 7 - 45mm |
| 49mm (Ultra) | 502×410 | Apple Watch Ultra (49mm) |

You must submit screenshots for every size you support. Check App Store Connect for the exact sizes required for your app's target OS version.

---

## 1. Capture with fastlane snapshot

### Check for Existing Screenshot Tests

```bash
find . -name "*.swift" \
  -path "*/WatchScreenshots/*" \
  -o -name "*WatchScreenshot*.swift"
```

### Discover Screens with Auggie

Query `codebase-retrieval`:
```
List all WatchKit/SwiftUI views that represent main user-facing watch screens
```

Watch apps have few screens — typically 3–5 maximum. Focus on the highest-value glanceable moments.

### Example WatchScreenshotTests.swift

```swift
import XCTest

final class WatchScreenshotTests: XCTestCase {

    override func setUpWithError() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        setupSnapshot(app)
        app.launch()
    }

    func testMainFaceScreenshot() {
        snapshot("01_MainFace")
    }

    func testComplicationDetailScreenshot() {
        let app = XCUIApplication()
        app.buttons["Detail"].tap()
        snapshot("02_ComplicationDetail")
    }

    func testListViewScreenshot() {
        let app = XCUIApplication()
        app.buttons["All Items"].tap()
        snapshot("03_ListView")
    }
}
```

Place this file in a dedicated `WatchScreenshotUITests` target that targets the **Watch App** extension scheme, not the iOS app scheme.

### Snapfile Configuration

```ruby
# watchOS devices — all sizes your app supports
devices([
  "Apple Watch Series 6 - 40mm",
  "Apple Watch Series 6 - 44mm",
  "Apple Watch Series 7 - 45mm",
  "Apple Watch Ultra (49mm)"
])

languages(["en-US"])

# The Watch App screenshot scheme (separate from iOS scheme)
scheme("YourWatchAppScreenshots")

output_directory(".screenshots/raw/watch")
clear_previous_screenshots(true)
```

### Important: Watch Scheme vs iOS Scheme

The screenshot scheme must target the **watchOS extension** or **Watch App** directly:
- Xcode: File → New Target → UI Testing Bundle → ensure "Target" is set to your Watch App, not the iOS app
- Scheme must be set to run on a Watch simulator, not iPhone

### Run Snapshot

```bash
fastlane snapshot
```

Screenshots land in `.screenshots/raw/watch/{device}/{language}/`.

---

## 2. Compositing Notes for Watch

Watch screenshots have unique compositing constraints:

- **No device bezels required** — App Store Connect accepts flat screenshots without device frames
- **If adding frames**: use easy-frame with watch-specific bezels, or skip frames entirely (watch UI speaks for itself)
- **Text overlays**: keep minimal — watch screen is small, overlaid text easily overwhelms
- **Background**: solid color or subtle gradient works best; busy backgrounds reduce legibility of the watch UI
- **No portrait/landscape distinction** — all watch screenshots are portrait

For compositing commands, see `premium-core/references/screenshots-compositing.md` — use the same pipeline but set output dimensions to match the watch resolution from the table above.

---

## 3. Upload with fastlane deliver

### Metadata Path

watchOS listings share the same metadata directory as the iOS parent app, but screenshots are separate:

```bash
fastlane deliver \
  --screenshots_path .screenshots/composed/watch \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

### Metadata Notes for Watch

watchOS listings do **not** have:
- Promotional text
- Subtitle (the subtitle field belongs to the iOS listing)

watchOS listings **do** have:
- Description (shared with iOS parent app in most cases — App Store Connect links them)
- What's New (separate field per platform)

For What's New on watchOS specifically, generate a separate release note focused on watch-specific changes. If nothing is watch-specific, it's acceptable to use the same text as iOS.

### Metadata Directory Layout for Watch

```
.screenshots/metadata/
├── en-US/
│   └── release_notes.txt    (What's New — used for watchOS too if not overridden)
└── watch/
    └── en-US/
        └── release_notes.txt (watch-specific override, if needed)
```

---

## 4. Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `No matching simulator found` | Watch simulator not installed | Xcode → Window → Devices and Simulators → add the missing watch size |
| `Test target not found` | Snapshot scheme targets iOS not watchOS | Create a separate UI test target that targets the Watch extension |
| `Screenshots wrong size` | Wrong device in Snapfile | Verify device strings match Xcode simulator names exactly |
| `Cannot connect to watch simulator` | Pairing issue | Launch Xcode, pair a Watch simulator to an iPhone simulator, then retry |
