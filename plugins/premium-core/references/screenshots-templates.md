# Screenshots Templates Reference

This document defines the configuration format, template structures, and variable resolution for the automated screenshot generation system. It covers iOS and Android screenshot capture, template rendering, and design token extraction.

## Config File Format

The `config.yaml` file is the single source of truth for screenshot generation. Place it at the root of your project.

### Full Example

```yaml
app:
  name: "MyApp"
  version: "1.0.0"
  identifier: "com.example.myapp"

platforms:
  ios:
    devices:
      - model: "iPhone 15 Pro"
        resolution: "1290x2796"
    capture_method: "xcodebuild"
    upload_method: "app_store_connect"

  android:
    devices:
      - model: "Pixel 8"
        resolution: "1440x3120"
    capture_method: "adb_screenshot"
    upload_method: "google_play"

screenshots:
  count: 5
  order:
    - template: "hero"
      screen: "onboarding"
      language: "en"
    - template: "standard"
      screen: "home"
      language: "en"
    - template: "standard"
      screen: "dashboard"
      language: "en"
    - template: "standard"
      screen: "settings"
      language: "en"
    - template: "standard"
      screen: "profile"
      language: "en"

brand:
  source: "design-tokens"
  overrides:
    primary_color: "#007AFF"
    secondary_color: "#5AC8FA"
    accent_color: "#FF2D55"
    text_color: "#000000"
    background_color: "#FFFFFF"
    font_family: "SF Pro Display"

strategy: "auto"
language: "en"
```

## Config Field Reference

| Field | Required | Default | Description |
|-------|----------|---------|-------------|
| `app.name` | Yes | — | Application display name |
| `app.version` | Yes | — | App version string |
| `app.identifier` | Yes | — | Bundle ID (iOS) or Package name (Android) |
| `platforms.ios.devices[].model` | Yes (iOS) | — | iPhone model (e.g., "iPhone 15 Pro") |
| `platforms.ios.devices[].resolution` | Yes (iOS) | — | Screen resolution in WxH format |
| `platforms.ios.capture_method` | No | "xcodebuild" | Method to capture screenshots (xcodebuild, simulator) |
| `platforms.ios.upload_method` | No | "app_store_connect" | Upload destination (app_store_connect, file) |
| `platforms.android.devices[].model` | Yes (Android) | — | Android device model |
| `platforms.android.devices[].resolution` | Yes (Android) | — | Screen resolution in WxH format |
| `platforms.android.capture_method` | No | "adb_screenshot" | Method to capture screenshots (adb_screenshot, emulator) |
| `platforms.android.upload_method` | No | "google_play" | Upload destination (google_play, file) |
| `screenshots.count` | Yes | — | Number of screenshots to generate |
| `screenshots.order[].template` | Yes | — | Template type: "hero" or "standard" |
| `screenshots.order[].screen` | Yes | — | Screen identifier in app (routing path or ID) |
| `screenshots.order[].language` | No | "en" | Language code for screenshot localization |
| `brand.source` | No | "design-tokens" | Token source: "design-tokens" or "manual" |
| `brand.overrides` | No | {} | Override specific brand variables |
| `strategy` | No | "auto" | Generation strategy: "auto" or "manual" |
| `language` | No | "en" | Default language for all screenshots |

## Standard Template

The standard template applies a device frame with consistent text styling, used for most screenshots.

### `templates/standard.yaml`

```yaml
name: "standard"
description: "Device frame with title, subtitle, and consistent styling"

layout: "device-frame"

frame:
  style: "modern"
  color: "$brand.frame_color"
  shadow: true
  shadow_blur: "12px"
  shadow_offset: "0 4px"

text:
  title:
    content: "$screen.title"
    position: "top"
    alignment: "center"
    max_lines: 2
    style:
      font_family: "$brand.font_family"
      font_size: "28pt"
      font_weight: "600"
      color: "$brand.text_color"
      line_height: "1.2"

  subtitle:
    content: "$screen.subtitle"
    position: "top"
    offset_top: "3.5rem"
    alignment: "center"
    max_lines: 3
    style:
      font_family: "$brand.font_family"
      font_size: "16pt"
      font_weight: "400"
      color: "$brand.secondary_text_color"
      line_height: "1.5"

screenshot:
  scale: "1.0"
  offset_x: "0"
  offset_y: "0"

background:
  type: "solid"
  value: "$brand.background_color"

padding:
  top: "2rem"
  bottom: "2rem"
  left: "1rem"
  right: "1rem"
```

## Hero Template

The hero template is optimized for app store feature graphics and app preview videos. It uses a larger screenshot with prominent text overlay.

### `templates/hero.yaml`

```yaml
name: "hero"
description: "Full-bleed hero template with large text and gradient background"

layout: "composed"

frame:
  style: "minimal"
  shadow: false

screenshot:
  scale: "0.75"
  offset_x: "center"
  offset_y: "bottom"

text:
  headline:
    content: "$screen.headline"
    position: "top-left"
    alignment: "left"
    max_lines: 3
    style:
      font_family: "$brand.font_family"
      font_size: "80pt"
      font_weight: "700"
      color: "$brand.text_color"
      line_height: "1.1"
      text_shadow: "0 2px 8px rgba(0, 0, 0, 0.2)"

  subheadline:
    content: "$screen.subheadline"
    position: "bottom-left"
    alignment: "left"
    max_lines: 2
    style:
      font_family: "$brand.font_family"
      font_size: "32pt"
      font_weight: "400"
      color: "$brand.secondary_text_color"
      line_height: "1.3"
      text_shadow: "0 1px 4px rgba(0, 0, 0, 0.1)"

logo:
  content: "$brand.logo_url"
  position: "top-right"
  width: "120px"
  height: "120px"

background:
  type: "gradient"
  value: "linear-gradient(135deg, $brand.primary_color 0%, $brand.secondary_color 100%)"

padding:
  top: "3rem"
  bottom: "3rem"
  left: "3rem"
  right: "3rem"
```

## Template Variable Resolution

The template rendering engine resolves variables in the following order:

### Resolution Order

1. **Config Overrides** — Variables explicitly set in `config.yaml` under `brand.overrides`
   - Example: `$brand.primary_color` → `#007AFF` (from config)

2. **Extracted Tokens** — Variables extracted from platform design systems
   - iOS: Color sets, font definitions from Xcode
   - Android: Theme attributes, color resources
   - Example: `$brand.primary_color` → extracted from iOS Color asset

3. **Defaults** — Fallback values when token not found
   - Background: `#FFFFFF` (white)
   - Text: `#000000` (black)
   - Font: System sans-serif

### Example Resolution

```yaml
# Template references
text:
  color: "$brand.primary_color"
  font_family: "$brand.font_family"
  background: "$brand.background_color"

# Resolution:
# 1. Check config.brand.overrides.primary_color
#    → Found: #007AFF
# 2. Check extracted tokens for font_family
#    → Found: "SF Pro Display" (iOS) or "Roboto" (Android)
# 3. Check extracted tokens for background_color
#    → Not found, use default: #FFFFFF
```

### Variable Namespace

- `$brand.*` — Brand and design system variables
- `$screen.*` — Screen-specific content (title, subtitle, etc.)
- `$device.*` — Device-specific properties (screen size, safe areas)
- `$platform.*` — Platform-specific values (os, sdk_version)

## Design Token Extraction

The system automatically extracts design tokens from native project files without manual configuration.

### iOS Token Extraction

#### Color Tokens

**Source:** Asset Catalog color sets and Color extensions

```swift
// Extracted from: Assets.xcassets/Colors/Primary.colorset/Contents.json
// Or from Color extension:
extension Color {
    static let primary = Color(red: 0, green: 0.48, blue: 1.0)
    static let secondary = Color(red: 0.35, green: 0.78, blue: 0.98)
    static let accent = Color(red: 1.0, green: 0.18, blue: 0.33)
}

// Mapping to $brand.* variables:
$brand.primary_color = #007AFF
$brand.secondary_color = #5AC8FA
$brand.accent_color = #FF2D55
```

**Extraction Process:**
1. Scan `Assets.xcassets/` for color set directories
2. Parse `Contents.json` for each color set
3. Grep source files for `Color.*static let` extensions
4. Build mapping: `primary` → `#007AFF`, etc.

#### Font Tokens

**Source:** Font extensions and font files in project

```swift
// Extracted from Font extension:
extension Font {
    static let headline = Font.system(size: 28, weight: .semibold, design: .default)
    static let body = Font.system(size: 16, weight: .regular, design: .default)
    static let caption = Font.system(size: 12, weight: .regular, design: .default)
}

// Mapping to $brand.* variables:
$brand.font_family = "SF Pro Display"
$brand.headline_font_size = 28pt
$brand.headline_font_weight = 600
```

**Extraction Process:**
1. Grep source files for `Font.*static let` patterns
2. Parse font definitions (size, weight, family)
3. Build mapping: `headline` → `28pt, 600 weight`, etc.

### Android Token Extraction

#### Color Tokens

**Source:** Theme attributes and colors.xml

```kotlin
// Extracted from Theme.kt:
object Theme {
    val primary = Color(0xFF007AFF)
    val secondary = Color(0xFF5AC8FA)
    val accent = Color(0xFFFF2D55)
    val background = Color(0xFFFFFFFF)
    val surface = Color(0xFFF5F5F5)
}

// Or from colors.xml:
<color name="primary">#007AFF</color>
<color name="secondary">#5AC8FA</color>
<color name="accent">#FF2D55</color>

// Mapping to $brand.* variables:
$brand.primary_color = #007AFF
$brand.secondary_color = #5AC8FA
$brand.accent_color = #FF2D55
```

**Extraction Process:**
1. Scan `res/values/colors.xml` for `<color>` elements
2. Grep `Theme.kt` or similar for `Color()` definitions
3. Parse hex color values
4. Build mapping: `primary` → `#007AFF`, etc.

#### Font Tokens

**Source:** Font family definitions and typography utilities

```kotlin
// Extracted from Theme.kt or Typography.kt:
object Typography {
    val headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 28.sp,
        fontWeight = FontWeight.Bold
    )
    val bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontSize = 16.sp,
        fontWeight = FontWeight.Normal
    )
}

// Mapping to $brand.* variables:
$brand.font_family = "Roboto"
$brand.headline_font_size = 28sp
$brand.headline_font_weight = 700
```

**Extraction Process:**
1. Grep `Theme.kt`, `Typography.kt`, or similar files for `TextStyle` definitions
2. Parse fontFamily, fontSize, fontWeight
3. Build mapping: `headlineLarge` → `28sp, 700 weight`, etc.

### Fallback Behavior

When a token cannot be extracted:

```yaml
# If $brand.primary_color not found:
# 1. Check config.brand.overrides.primary_color
# 2. If still not found, use platform default:
#    iOS: UIColor.systemBlue
#    Android: Material3.onBackground

# If $brand.font_family not found:
# 1. Check config.brand.overrides.font_family
# 2. If still not found, use platform default:
#    iOS: ".SF Pro Text"
#    Android: "Roboto"
```

### Extraction Scope

**iOS:**
- `Assets.xcassets/` (color sets)
- `*.swift` files (Color/Font extensions)
- `project.pbxproj` (font file references)

**Android:**
- `res/values/colors.xml`
- `res/values/themes.xml`
- `*.kt` files (Theme, Typography, Color definitions)
- `res/font/` (font file references)

### No Extraction Fallback

If no tokens can be extracted and no config overrides are provided, use safe defaults:

```yaml
$brand.primary_color: "#007AFF"           # iOS System Blue
$brand.secondary_color: "#5AC8FA"         # Light Blue
$brand.accent_color: "#FF3B30"            # System Red
$brand.text_color: "#000000"              # Black
$brand.secondary_text_color: "#666666"    # Dark Gray
$brand.background_color: "#FFFFFF"        # White
$brand.frame_color: "#F5F5F5"             # Light Gray
$brand.font_family: "system"              # Platform default sans-serif
$brand.headline_font_size: "28pt"
$brand.body_font_size: "16pt"
$brand.caption_font_size: "12pt"
```
