# Screenshot Compositing Pipeline

Reference guide for compositing app screenshots with device frames, text overlays, and branded backgrounds.

## Tool Detection

Check for ImageMagick availability and optional easy-frame:

```bash
#!/bin/bash

# Detect ImageMagick version
if command -v magick &> /dev/null; then
  IM="magick"
  IM_VERSION=7
elif command -v convert &> /dev/null; then
  IM="convert"
  IM_VERSION=6
else
  echo "Error: ImageMagick not found. Install with: brew install imagemagick"
  exit 1
fi

# Optional easy-frame check (Swift CLI — github.com/alschmut/EasyFrameCommand)
# Install: clone repo, then run with `swift run easy-frame <path>`
# Or build once: `swift build -c release`, copy binary to PATH
EASY_FRAME_REPO="${EASY_FRAME_REPO:-$HOME/.easy-frame}"
if [ -d "$EASY_FRAME_REPO/Package.swift" ]; then
  HAS_EASY_FRAME=true
elif command -v easy-frame &> /dev/null; then
  HAS_EASY_FRAME=true
else
  HAS_EASY_FRAME=false
fi

echo "Using ImageMagick $IM_VERSION: $IM"
echo "easy-frame available: $HAS_EASY_FRAME"
```

## Device Dimensions Table

Standard device viewport and safe frame dimensions (width x height):

| Device | Viewport | Safe Frame | Notes |
|--------|----------|-----------|-------|
| iPhone 16 Pro Max | 1320 x 2868 | 1244 x 2792 | 6.9" Super Retina XDR |
| iPhone 16 | 1179 x 2556 | 1107 x 2480 | 6.1" Super Retina XDR |
| iPhone 16 Plus | 1290 x 2796 | 1218 x 2720 | 6.7" Super Retina XDR |
| iPad Pro 13" | 2048 x 2732 | 1962 x 2646 | M4 chip |
| iPad Air 11" | 1668 x 2388 | 1582 x 2302 | M2 chip |
| Android Phone | 1290 x 2796 | 1234 x 2740 | 6.7" reference |
| Tablet 7" | 1600 x 2560 | 1534 x 2474 | Standard 7-inch |
| Tablet 10" | 2048 x 2732 | 1962 x 2646 | Standard 10-inch |

## Per-Screenshot Pipeline

Each screenshot goes through 4 sequential stages:

### Stage 1: Resize

Resize raw screenshot to target dimensions using ImageMagick. Uses center gravity with canvas extension to maintain aspect ratio:

```bash
DEVICE="iPhone 16 Pro Max"  # or from table above
WIDTH=1320
HEIGHT=2868
RAW_PNG="raw.png"
RESIZED_PNG="resized.png"

# Resize with center gravity and canvas extension
# ^ = aspect-ratio preserving resize to fill dimensions
# -gravity center = align to center if dimensions don't match
# -extent = canvas size
$IM "$RAW_PNG" \
  -resize "${WIDTH}x${HEIGHT}^" \
  -gravity center \
  -extent "${WIDTH}x${HEIGHT}" \
  "$RESIZED_PNG"

# Verify dimensions
$IM identify "$RESIZED_PNG"  # Should show WIDTHxHEIGHT
```

### Stage 2: Device Frame

Add device bezel using easy-frame (preferred) or ImageMagick fallback:

#### Option A: easy-frame (Preferred — github.com/alschmut/EasyFrameCommand)

easy-frame uses an `EasyFrame.json` config file and a directory convention. It reads raw screenshots from `raw-screenshots/{locale}/` and outputs framed screenshots to `screenshots/{locale}/`.

**Setup (one-time):**
```bash
# Clone to a known location
git clone https://github.com/alschmut/EasyFrameCommand.git ~/.easy-frame
# Or build a standalone binary
cd ~/.easy-frame && swift build -c release
cp .build/release/easy-frame /usr/local/bin/easy-frame
```

**EasyFrame.json** (place in `.screenshots/raw-screenshots/`):
```json
{
  "pages": [
    {
      "languages": [
        { "locale": "en-US", "title": "Headline Text", "description": "Subtext" }
      ],
      "screenshot": "1-screen-name"
    }
  ]
}
```

**Run:**
```bash
# From cloned repo
swift run easy-frame .screenshots

# Or if binary is on PATH
easy-frame .screenshots
```

easy-frame reads `raw-screenshots/` and outputs to `screenshots/`. It uses SwiftUI + ImageRenderer internally (~400 lines of Swift). Fork the repo for custom layouts — edit `Sources/EasyFrameCommand/View/ScreenshotDesignView.swift`.

**Supported devices:** See `Sources/EasyFrameCommand/Model/SupportedDevice.swift`. Device frames sourced from fastlane/frameit-frames.

```bash
DEVICE_ID="iPhone16ProMax"  # Device identifier for easy-frame
RESIZED_PNG="resized.png"
FRAMED_PNG="framed.png"

# Composite screenshot into device frame
easy-frame --device "$DEVICE_ID" \
  --screenshot "$RESIZED_PNG" \
  --output "$FRAMED_PNG"

# Verify output
ls -lh "$FRAMED_PNG"
```

#### Option B: ImageMagick Composite (Fallback)

```bash
RESIZED_PNG="resized.png"
FRAME_OVERLAY="device-frame.png"  # Pre-rendered frame with transparency
FRAMED_PNG="framed.png"

# Composite screenshot under frame overlay
$IM "$RESIZED_PNG" "$FRAME_OVERLAY" \
  -compose DstOver \
  -composite \
  "$FRAMED_PNG"
```

#### Option C: Rounded Corners (No Frame)

```bash
RESIZED_PNG="resized.png"
FRAMED_PNG="framed.png"
CORNER_RADIUS=60

# Add rounded corners with transparent background
$IM "$RESIZED_PNG" \
  -background transparent \
  -gravity center \
  -extent "${WIDTH}x${HEIGHT}" \
  \( +clone -alpha extract \
    -draw "fill black polygon 0,0 0,$CORNER_RADIUS \
           $CORNER_RADIUS,0 fill white circle $CORNER_RADIUS,$CORNER_RADIUS $CORNER_RADIUS,0" \
    \( +clone -flip \) -compose Multiply -composite \
    \( +clone -flop \) -compose Multiply -composite \
    \( +clone -flip -flop \) -compose Multiply -composite \
  \) -alpha off -compose CopyOpacity -composite \
  "$FRAMED_PNG"
```

### Stage 3: Text Overlay

Compose text overlay on top of framed screenshot. Standard and hero variants:

#### Standard Layout

```bash
FRAMED_PNG="framed.png"
FONT="/System/Library/Fonts/SFProDisplay-Bold.ttf"  # macOS
# FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"  # Linux
POINTSIZE=72
TEXT_COLOR="white"
TEXT="App Feature Name"
TEXT_OVERLAY="text-overlay.png"

# Create text overlay PNG
$IM -size "${WIDTH}x" \
  -font "$FONT" \
  -pointsize "$POINTSIZE" \
  -fill "$TEXT_COLOR" \
  -gravity center \
  -background none \
  caption:"$TEXT" \
  "$TEXT_OVERLAY"

# Composite text onto framed screenshot
FINAL_PNG="final.png"
$IM "$FRAMED_PNG" "$TEXT_OVERLAY" \
  -compose over \
  -gravity south \
  -geometry +0+100 \
  -composite \
  "$FINAL_PNG"
```

#### Hero Layout (Logo + Text + Subtext)

```bash
FRAMED_PNG="framed.png"
LOGO_PNG="logo.png"  # Brand logo 300x300 or similar
FONT_MAIN="/System/Library/Fonts/SFProDisplay-Bold.ttf"
FONT_SUB="/System/Library/Fonts/SFProDisplay-Regular.ttf"
POINTSIZE_MAIN=72
POINTSIZE_SUB=48
TEXT_COLOR="white"
TEXT_MAIN="Main Feature"
TEXT_SUB="Subheadline description"
LOGO_OPACITY=0.9

# Create main text overlay
$IM -size "${WIDTH}x" \
  -font "$FONT_MAIN" \
  -pointsize "$POINTSIZE_MAIN" \
  -fill "$TEXT_COLOR" \
  -gravity center \
  -background none \
  caption:"$TEXT_MAIN" \
  text-main.png

# Create subtext overlay (smaller, lower opacity)
$IM -size "${WIDTH}x" \
  -font "$FONT_SUB" \
  -pointsize "$POINTSIZE_SUB" \
  -fill "$TEXT_COLOR" \
  -gravity center \
  -background none \
  caption:"$TEXT_SUB" \
  text-sub.png

# Apply opacity to subtext
$IM text-sub.png -alpha on \
  -channel A -evaluate multiply "$LOGO_OPACITY" +channel \
  text-sub-faded.png

# Composite logo onto framed screenshot
$IM "$FRAMED_PNG" "$LOGO_PNG" \
  -compose over \
  -gravity north \
  -geometry +0+200 \
  -composite \
  temp-with-logo.png

# Composite main text
$IM temp-with-logo.png text-main.png \
  -compose over \
  -gravity center \
  -geometry +0+0 \
  -composite \
  temp-with-text.png

# Composite subtext
$IM temp-with-text.png text-sub-faded.png \
  -compose over \
  -gravity south \
  -geometry +0+150 \
  -composite \
  final-with-text.png

# Cleanup temporaries
rm text-main.png text-sub.png text-sub-faded.png temp-with-*.png
```

### Stage 4: Final Compose

Composite text + framed screenshot onto branded background:

#### Solid Color Background

```bash
FINAL_PNG="final-with-text.png"
BG_COLOR="#1A1A2E"  # Dark blue
OUTPUT_PNG="composed.png"

# Create solid background
$IM xc:"$BG_COLOR" \
  -size "${WIDTH}x${HEIGHT}" \
  "$BG_COLOR" \
  composed-bg.png

# Composite screenshot + text onto background
$IM composed-bg.png "$FINAL_PNG" \
  -compose over \
  -gravity center \
  -composite \
  "$OUTPUT_PNG"

rm composed-bg.png
```

#### Gradient Background

```bash
FINAL_PNG="final-with-text.png"
GRAD_FROM="#FF6B6B"  # Red
GRAD_TO="#4ECDC4"    # Teal
OUTPUT_PNG="composed.png"

# Create gradient background (top to bottom)
$IM -size "${WIDTH}x${HEIGHT}" \
  gradient:"$GRAD_FROM-$GRAD_TO" \
  composed-bg.png

# Composite screenshot + text onto gradient
$IM composed-bg.png "$FINAL_PNG" \
  -compose over \
  -gravity center \
  -composite \
  "$OUTPUT_PNG"

rm composed-bg.png
```

#### Custom Image Background

```bash
FINAL_PNG="final-with-text.png"
BG_IMAGE="background.jpg"
OUTPUT_PNG="composed.png"

# Resize background to fill dimensions
$IM "$BG_IMAGE" \
  -resize "${WIDTH}x${HEIGHT}^" \
  -gravity center \
  -extent "${WIDTH}x${HEIGHT}" \
  composed-bg.png

# Composite screenshot + text onto background
$IM composed-bg.png "$FINAL_PNG" \
  -compose over \
  -gravity center \
  -composite \
  "$OUTPUT_PNG"

rm composed-bg.png
```

## Error Recovery

Handle common failures gracefully:

| Failure | Root Cause | Recovery |
|---------|-----------|----------|
| Raw PNG missing | Bad input path | Skip screenshot, log warning, continue |
| ImageMagick command fails | Invalid parameters or syntax | Log full command + stderr, skip screenshot |
| Font not found | Font file path invalid | Fallback to system default font (`*` for auto-selection) |
| Device frame missing | easy-frame not installed or device unknown | Skip framing, apply rounded corners only |
| Text overflow | Long text exceeds width | Truncate text, reduce pointsize, or wrap to multiple lines |
| Dimensions mismatch | Device table inconsistency | Re-run resize stage with correct dimensions |
| Out of memory | Large image or composite | Reduce dimensions, process in parallel with memory limits |

**Recovery template:**

```bash
set -e  # Exit on error

# Wrap stages with error handling
if ! $IM "$RAW_PNG" -resize ... "$RESIZED_PNG"; then
  echo "Warning: Resize failed for $RAW_PNG" >&2
  echo "Command: $IM "$RAW_PNG" -resize ..." >&2
  exit 1
fi

if [ ! -f "$RESIZED_PNG" ]; then
  echo "Error: Resized PNG not created" >&2
  exit 1
fi

# Continue with next stage...
```

## Output Structure

Save composed screenshots in organized directory structure:

```
.screenshots/composed/
├── ios/
│   ├── iPhone16ProMax/
│   │   ├── 01-hero-screen.png
│   │   ├── 02-feature-detail.png
│   │   └── 03-settings-screen.png
│   ├── iPhone16/
│   │   ├── 01-hero-screen.png
│   │   └── ...
│   └── iPad/
│       ├── 01-hero-screen.png
│       └── ...
├── android/
│   ├── phone/
│   │   ├── 01-hero-screen.png
│   │   └── ...
│   ├── tablet-7/
│   │   ├── 01-hero-screen.png
│   │   └── ...
│   └── tablet-10/
│       ├── 01-hero-screen.png
│       └── ...
└── web/
    ├── 01-hero-screen.png
    ├── 02-feature-detail.png
    └── ...
```

**Naming convention:**
- Hero screenshot: `01-hero-screen.png` (featured image, hero layout)
- Standard screenshots: `02-feature-name.png`, `03-another-feature.png` etc. (incremented, feature name lowercase)
- Consistency: Use same numbering across all devices for matching feature images

## Complete Pipeline Example

Full bash script orchestrating all stages:

```bash
#!/bin/bash

# Configuration
IM="magick"
DEVICE="iPhone 16 Pro Max"
WIDTH=1320
HEIGHT=2868
DEVICE_ID="iPhone16ProMax"
RAW_PNG="raw.png"
BG_COLOR="#1A1A2E"
FONT="/System/Library/Fonts/SFProDisplay-Bold.ttf"
POINTSIZE=72
TEXT="Feature Name"
OUTPUT_PNG="composed.png"

set -e
trap "echo 'Pipeline failed' >&2; exit 1" ERR

echo "Stage 1: Resize..."
$IM "$RAW_PNG" \
  -resize "${WIDTH}x${HEIGHT}^" \
  -gravity center \
  -extent "${WIDTH}x${HEIGHT}" \
  resized.png

echo "Stage 2: Device Frame..."
if easy-frame --device "$DEVICE_ID" --screenshot resized.png --output framed.png 2>/dev/null; then
  echo "  (easy-frame applied)"
else
  echo "  (easy-frame unavailable, using rounded corners)"
  cp resized.png framed.png
fi

echo "Stage 3: Text Overlay..."
$IM -size "${WIDTH}x" \
  -font "$FONT" \
  -pointsize "$POINTSIZE" \
  -fill white \
  -gravity center \
  -background none \
  caption:"$TEXT" \
  text-overlay.png

$IM framed.png text-overlay.png \
  -compose over \
  -gravity south \
  -geometry +0+100 \
  -composite \
  final.png

echo "Stage 4: Compose Background..."
$IM xc:"$BG_COLOR" -size "${WIDTH}x${HEIGHT}" final.png \
  -compose over \
  -gravity center \
  -composite \
  "$OUTPUT_PNG"

echo "Done: $OUTPUT_PNG"
$IM identify "$OUTPUT_PNG"

# Cleanup
rm resized.png framed.png text-overlay.png final.png
```
