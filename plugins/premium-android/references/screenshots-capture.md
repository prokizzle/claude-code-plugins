# Android Screenshot Capture and Upload

## 1. Capture with Compose Screenshot Tests

### Check for Existing Tests

```bash
find . -name "*Screenshot*.kt" -path "*/test/*" -o -name "*Screenshot*.kt" -path "*/androidTest/*"
```

### Generate Tests with Auggie

If no screenshot tests exist, use Auggie to discover screens:

> Query: "List all Composable functions that represent main user-facing screens"

Auggie will return a list of composables (e.g., `HomeScreen`, `ProfileScreen`, `OnboardingScreen`) that become the basis for your screenshot test class.

### Example Screenshot Test Class

```kotlin
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import org.junit.Rule
import org.junit.Test
import java.io.File
import javax.imageio.ImageIO

class AppScreenshotTests {

    @get:Rule
    val composeTestRule = createComposeRule()

    @Test
    fun captureHomeScreen() {
        composeTestRule.setContent {
            AppTheme {
                HomeScreen()
            }
        }
        saveScreenshot("home_screen")
    }

    @Test
    fun captureProfileScreen() {
        composeTestRule.setContent {
            AppTheme {
                ProfileScreen()
            }
        }
        saveScreenshot("profile_screen")
    }

    private fun saveScreenshot(name: String) {
        val bitmap = composeTestRule.onRoot().captureToImage().asAndroidBitmap()
        val outputDir = File(".screenshots/raw/android/phone").also { it.mkdirs() }
        val file = File(outputDir, "$name.png")
        ImageIO.write(bitmap.toBufferedImage(), "png", file)
    }
}
```

Output directory: `.screenshots/raw/android/phone/`

### Alternative: AGP 8.5+ Built-in Screenshot Tests

For projects on AGP 8.5+, use the built-in `screenshotTest` source set with `@Preview` composables — no test rule boilerplate needed.

```kotlin
// In src/screenshotTest/kotlin/com/example/PreviewScreenshots.kt
import androidx.compose.runtime.Composable
import androidx.compose.ui.tooling.preview.Preview

@Preview(showBackground = true)
@Composable
fun HomeScreenPreview() {
    AppTheme {
        HomeScreen()
    }
}
```

Update golden screenshots:

```bash
./gradlew updateScreenshotTest
```

### Run Commands

```bash
# Run custom screenshot tests
./gradlew testDebugUnitTest --tests "*.screenshots.*"

# Update AGP built-in screenshot goldens
./gradlew updateScreenshotTest
```

---

## 2. Upload with fastlane supply

### Prerequisites

- Google Play service account JSON key (stored as `SUPPLY_JSON_KEY` env var or in a `Supplyfile`)
- Screenshots placed at `.screenshots/composed/android/`
- Metadata directory at `.screenshots/metadata/`

### Upload Command

```bash
fastlane supply \
  --screenshots_path .screenshots/composed/android \
  --metadata_path .screenshots/metadata \
  --skip_upload_apk true \
  --skip_upload_aab true
```

### Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| Service account not found | Missing credentials | Set `SUPPLY_JSON_KEY` env var or add key path to `Supplyfile` |
| Package not found | Wrong app identifier | Verify `bundle_id` matches Play Console package name |
| Screenshot rejected | Invalid dimensions | Check Play Store limits: min 320px, max 3840px per side |
| Unauthorized | Insufficient IAM role | Verify service account has **Release manager** role in Play Console |
