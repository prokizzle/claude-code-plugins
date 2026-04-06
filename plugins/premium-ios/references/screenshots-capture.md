# iOS Screenshot Capture and Upload

Reference for generating App Store screenshots with fastlane snapshot and uploading with fastlane deliver.

---

## 1. Capture with fastlane snapshot

### Check for Existing Screenshot Tests

Before generating new tests, check if screenshot tests already exist:

```bash
find . -name "*.swift" -path "*/ScreenshotTests/*" \
  -o -name "*Screenshots*.swift"
```

### Discover Screens with Auggie

If no screenshot tests exist, use Auggie to identify all main user-facing screens:

Query `codebase-retrieval`:
```
List all SwiftUI views that represent main user-facing screens
```

Use the results to populate snapshot calls in the test file.

### Example ScreenshotTests.swift

```swift
import XCTest

final class ScreenshotTests: XCTestCase {

    override func setUpWithError() throws {
        continueAfterFailure = false
        let app = XCUIApplication()
        setupSnapshot(app)
        app.launch()
    }

    func testHomeScreenshot() {
        let app = XCUIApplication()
        snapshot("01_Home")
    }

    func testOnboardingScreenshot() {
        let app = XCUIApplication()
        // Navigate to onboarding state
        app.buttons["Get Started"].tap()
        snapshot("02_Onboarding")
    }

    func testDashboardScreenshot() {
        let app = XCUIApplication()
        // Navigate to authenticated dashboard
        snapshot("03_Dashboard")
    }

    func testSettingsScreenshot() {
        let app = XCUIApplication()
        app.tabBars.buttons["Settings"].tap()
        snapshot("04_Settings")
    }
}
```

### Snapfile Configuration

The `Snapfile` is generated from `config.yaml` values. Place it at `fastlane/Snapfile`:

```ruby
# Devices to capture — use App Store required sizes
devices([
  "iPhone 16 Pro Max",
  "iPhone 16 Pro",
  "iPhone SE (3rd generation)",
  "iPad Pro 13-inch (M4)"
])

# Locales to capture
languages([
  "en-US",
  "es-ES",
  "fr-FR"
])

# Xcode scheme containing the screenshot test target
scheme("YourAppScreenshots")

# Where raw screenshots land
output_directory(".screenshots/raw/ios")

# Remove previous run output before each capture
clear_previous_screenshots(true)

# Override status bar for clean screenshots
override_status_bar(true)

# Test target name
app_identifier("com.example.yourapp")
```

**`config.yaml` source fields:**

| Field | Snapfile key | Example value |
|---|---|---|
| `screenshot_devices` | `devices` | `["iPhone 16 Pro Max"]` |
| `screenshot_languages` | `languages` | `["en-US"]` |
| `screenshot_scheme` | `scheme` | `"AppScreenshots"` |
| `screenshot_output` | `output_directory` | `".screenshots/raw/ios"` |

### Run Snapshot

```bash
fastlane snapshot
```

Screenshots land in `.screenshots/raw/ios/{device}/{language}/`.

---

## 2. Upload with fastlane deliver

### Prerequisites

One of the following must be configured before running deliver:

**Option A — App Store Connect API key (recommended):**
```bash
export APP_STORE_CONNECT_API_KEY_KEY_ID="XXXXXXXXXX"
export APP_STORE_CONNECT_API_KEY_ISSUER_ID="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
export APP_STORE_CONNECT_API_KEY_KEY_FILEPATH="~/.appstoreconnect/private_keys/AuthKey_XXXXXXXXXX.p8"
```

**Option B — Apple ID session:**
```bash
export FASTLANE_USER="you@example.com"
export FASTLANE_PASSWORD="your-password"
# Or generate a stored session:
fastlane spaceauth -u you@example.com
```

### Upload Screenshots + Metadata

Use after compositing screenshots (e.g., via screenshot-compose step):

```bash
fastlane deliver \
  --screenshots_path .screenshots/composed/ios \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

- `--skip_binary_upload true` — uploads assets only, does not submit a new build
- `--force` — skips the HTML preview confirmation prompt

### Upload Metadata Only

To update App Store text (description, keywords, release notes) without touching screenshots:

```bash
fastlane deliver \
  --skip_screenshots true \
  --metadata_path .screenshots/metadata \
  --skip_binary_upload true \
  --force
```

### Metadata Directory Layout

```
.screenshots/metadata/
├── en-US/
│   ├── description.txt
│   ├── keywords.txt
│   ├── name.txt
│   ├── promotional_text.txt
│   ├── release_notes.txt
│   └── subtitle.txt
├── es-ES/
│   └── ...
└── fr-FR/
    └── ...
```

---

## 3. Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `No Apple ID provided` | Missing credentials | Run `fastlane deliver init` or set `FASTLANE_USER` |
| `Could not find app with bundle identifier` | Wrong bundle ID | Verify `app_identifier` in `Appfile` or `--app_identifier` flag matches App Store Connect |
| `Screenshot dimensions rejected` | Wrong image size | Check [required screenshot sizes](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications); re-run snapshot on correct devices |
| `Session expired` | Apple ID session stale | Regenerate with `fastlane spaceauth` or switch to API key auth |
| `Transporter not found` | Xcode tools missing | Run `xcode-select --install` and ensure Transporter is installed |
| `Invalid screenshot count` | Too many or too few per locale | App Store requires 1–10 screenshots per device per locale |
