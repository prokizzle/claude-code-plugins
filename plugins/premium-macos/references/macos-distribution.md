# macOS Distribution

Reference for Mac App Store, direct distribution, notarization, signing, and auto-updates.

## Distribution Strategy Decision

Choose one or both:

| Channel | Pros | Cons |
|---------|------|------|
| Mac App Store | Discovery, trust, family sharing, auto-updates | Sandbox required, 30% commission, review delays |
| Direct | Full control, no commission, faster releases | Must handle updates, notarization required, no App Store discovery |
| Both | Maximum reach | Maintain two build configs, sandbox + non-sandbox entitlements |

## Mac App Store Distribution

### Code Signing

- **Certificate:** Apple Distribution (for App Store submission)
- **Provisioning profile:** Mac App Store provisioning profile from Developer Portal
- Automatic signing in Xcode recommended; manual for CI/CD

### Sandbox Entitlements

Required for App Store. Configure in `.entitlements` file:

| Entitlement | Key | Use Case |
|-------------|-----|----------|
| App Sandbox | `com.apple.security.app-sandbox` | Required (always `true`) |
| Network Client | `com.apple.security.network.client` | HTTP/HTTPS requests |
| Network Server | `com.apple.security.network.server` | Local server/socket |
| File Read (User) | `com.apple.security.files.user-selected.read-only` | Open panel files |
| File Read/Write (User) | `com.apple.security.files.user-selected.read-write` | Save panel files |
| Camera | `com.apple.security.device.camera` | Camera access |
| Microphone | `com.apple.security.device.microphone` | Audio input |
| USB | `com.apple.security.device.usb` | USB device access |
| Bluetooth | `com.apple.security.device.bluetooth` | Bluetooth access |

### App Review

- Privacy manifest required (`PrivacyInfo.xcprivacy`)
- Must declare required reason APIs
- Encryption export compliance (`ITSAppUsesNonExemptEncryption`)
- Screenshots: at least 1280x800 or 1440x900 recommended

Axiom skill: `npx skills use CharlesWiltgen/Axiom@axiom-app-store-submission` for App Review guidelines and common rejection reasons.

## Direct Distribution

### Developer ID Signing

- **Certificate:** Developer ID Application (not Apple Distribution)
- Sign with: `codesign --deep --force --verify --verbose --sign "Developer ID Application: Team Name (TEAM_ID)" MyApp.app`
- Verify: `codesign --verify --deep --strict MyApp.app`

### Notarization

Apple scans the app for malware. Required for Gatekeeper acceptance:

```bash
# Submit for notarization
xcrun notarytool submit MyApp.zip \
    --apple-id "dev@example.com" \
    --team-id "TEAM_ID" \
    --password "@keychain:AC_PASSWORD" \
    --wait

# Check status
xcrun notarytool info <submission-id> \
    --apple-id "dev@example.com" \
    --team-id "TEAM_ID" \
    --password "@keychain:AC_PASSWORD"

# Staple the ticket to the app
xcrun stapler staple MyApp.app
```

### Hardened Runtime

Required for notarization. Enable in build settings or entitlements:

```
com.apple.security.cs.allow-jit = false (default)
com.apple.security.cs.allow-unsigned-executable-memory = false (default)
com.apple.security.cs.disable-library-validation = false (default)
```

Only enable exceptions if absolutely necessary. Each weakens security posture.

### Gatekeeper Compliance

- Signed + notarized + stapled = Gatekeeper passes silently
- Unsigned = "cannot be opened" dialog (blocked by default)
- Test with: `spctl --assess --verbose MyApp.app`

## Auto-Updates: Sparkle Framework

For direct distribution only (App Store handles updates automatically).

```swift
// Package.swift dependency
.package(url: "https://github.com/sparkle-project/Sparkle", from: "2.0.0")
```

Setup:
1. Generate EdDSA key pair: `./bin/generate_keys`
2. Host `appcast.xml` on your server
3. Add `SUFeedURL` to Info.plist pointing to appcast
4. Integrate `SPUStandardUpdaterController` in AppDelegate or SwiftUI App

Axiom skill: `npx skills use CharlesWiltgen/Axiom@axiom-shipping` for release workflows and CI/CD patterns.

## Installer Packaging

### DMG (Disk Image)

Standard for drag-to-Applications installation:

```bash
hdiutil create -volname "MyApp" -srcfolder MyApp.app -ov MyApp.dmg
# Sign the DMG
codesign --sign "Developer ID Application: Team Name" MyApp.dmg
# Notarize the DMG
xcrun notarytool submit MyApp.dmg --apple-id ... --wait
xcrun stapler staple MyApp.dmg
```

### PKG (Installer Package)

For apps needing system-level installation (launch daemons, helper tools):

```bash
pkgbuild --root ./payload --identifier com.example.myapp --version 1.0 MyApp.pkg
productsign --sign "Developer ID Installer: Team Name" MyApp.pkg MyApp-signed.pkg
```

## Universal Binary

Build for both Apple Silicon and Intel:

```bash
xcodebuild -scheme MyApp -destination "generic/platform=macOS" \
    ARCHS="arm64 x86_64" ONLY_ACTIVE_ARCH=NO
```

Verify: `lipo -info MyApp.app/Contents/MacOS/MyApp` should show `arm64 x86_64`.

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-app-store-submission` — App Review guidelines, rejection reasons, metadata requirements
- `npx skills use CharlesWiltgen/Axiom@axiom-shipping` — Release workflows, CI/CD, versioning, changelog generation
