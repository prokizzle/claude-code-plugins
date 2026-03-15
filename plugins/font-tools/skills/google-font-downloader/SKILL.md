---
name: google-font-downloader
description: Use when downloading Google Fonts for self-hosting, offline use, or adding custom fonts to iOS/web projects. Triggers on 'download font', 'self-host Google Fonts', 'add Google Font to project', 'custom font iOS', 'woff2 to ttf'
---

# Google Font Downloader

CLI tool to download Google Fonts for self-hosting. Downloads `.woff2` font files and generates a CSS file with `@font-face` declarations.

## Usage

```bash
google-font-downloader "<google-fonts-css-url>"
```

## Constructing the URL

URL format: `https://fonts.googleapis.com/css?family=<Name>:<weights>`

| Example | URL |
|---------|-----|
| Inter 400,700 | `https://fonts.googleapis.com/css?family=Inter:400,700` |
| Open Sans italic | `https://fonts.googleapis.com/css?family=Open+Sans:400,400i,700,700i` |
| Multiple families | `https://fonts.googleapis.com/css?family=Inter:400\|Roboto:700` |

## Output

Run from the directory where you want fonts saved:

```
./google-fonts-<timestamp>.css    # @font-face declarations (fix paths for your project)
./fonts/<font-name>/<version>/    # .woff2 font files
```

## Workflow: Add to iOS Project

iOS requires `.ttf` or `.otf` files — `.woff2` won't work natively. Full workflow:

**Prerequisites**: `pip install brotli` (required by fonttools for woff2 decompression)

```bash
# 1. Download fonts to a temp directory
cd /tmp && mkdir -p font-download && cd font-download
google-font-downloader "https://fonts.googleapis.com/css?family=Inter:400,700"

# 2. Convert all woff2 → ttf using fonttools
find fonts -name "*.woff2" -exec fonttools ttLib.woff2 decompress {} \;

# 3. Collect .ttf files and rename from hashes to readable names
# Inspect the CSS file to map hash filenames to weight/style variants
cat google-fonts-*.css
# Then rename: mv <hash>.ttf Inter-Regular.ttf, Inter-Bold.ttf, etc.

# 4. Copy .ttf files into your Xcode project's Fonts/ directory
cp fonts/**/*.ttf /path/to/YourApp/Resources/Fonts/
```

Then in Xcode:
1. Add the `.ttf` files to your target (ensure "Copy items if needed" is checked)
2. Add each filename to `Info.plist` → `Fonts provided by application` (`UIAppFonts`)
3. Use in SwiftUI: `.font(.custom("Inter-Regular", size: 16))`
4. Use in UIKit: `UIFont(name: "Inter-Regular", size: 16)`

**Tip**: The font's PostScript name (used in code) may differ from the filename. Check with:
```bash
fonttools ttx -t name YourFont.ttf | grep -A1 'namerecord nameID="6"'
```

## Workflow: Add to Web Project

```bash
cd your-project/public/fonts
google-font-downloader "https://fonts.googleapis.com/css?family=Inter:400,700"
```

1. Update CSS file paths to match your project structure
2. Replace Google Fonts `<link>` tags with local CSS import

## Common Mistakes

- **Wrong directory**: Files are written to cwd — always `cd` first
- **Missing quotes**: Always quote the URL to prevent shell interpretation of `&` and `|`
- **Using woff2 in iOS**: iOS doesn't support woff2 natively — convert to `.ttf` first
- **Wrong font name in code**: The PostScript name used in `UIFont(name:)` may differ from the filename — use `fonttools` to check
