# macOS Detection Rules

Detection signals for each area. Used by all verb skills (init, create, refactor, audit) to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Area: window-management

**Primary signals:**
- `grep -r "WindowGroup" --include="*.swift"` — SwiftUI window scene defined
- `grep -r "NSWindow\|NSWindowController" --include="*.swift"` — AppKit window management
- `grep -r "defaultSize\|windowResizability" --include="*.swift"` — Window sizing configured

**Quality signals:**
- `grep -r "minSize\|maxSize\|contentMinSize" --include="*.swift"` — Resize constraints set
- `grep -r "openWindow\|WindowGroup.*id:" --include="*.swift"` — Multi-window support
- `grep -r "windowResizeAnchor" --include="*.swift"` — Tahoe resize animations
- Window state persists across launches (automatic for SwiftUI WindowGroup)
- Full screen support configured

**Status:**
- ✗ No WindowGroup, no NSWindow — app has no window management
- ⚠ WindowGroup exists but no resize constraints, no multi-window, no state persistence
- ✓ WindowGroup + resize constraints + multi-window (if applicable) + full screen support

## Area: appkit-integration

**Primary signals:**
- `grep -r "NSHostingView\|NSViewRepresentable\|NSViewControllerRepresentable" --include="*.swift"` — Scene bridging
- `grep -r "NSSplitViewController\|NavigationSplitView" --include="*.swift"` — Split view layout
- `grep -r "NSGestureRecognizerRepresentable" --include="*.swift"` — Gesture bridging

**Quality signals:**
- `grep -r "NSGlassEffectView\|\.glassEffect" --include="*.swift"` — Liquid Glass adopted
- `grep -r "NSBackgroundExtensionView" --include="*.swift"` — Content extends under sidebar
- `grep -r "NSToolbar" --include="*.swift"` — Toolbar present (auto-glass in Tahoe)
- `grep -r "NSVisualEffectView" --include="*.swift"` — Deprecated visual effect (should migrate)

**Status:**
- ✗ No AppKit bridging, no split view — pure SwiftUI without macOS patterns
- ⚠ Bridging exists but `NSVisualEffectView` still used, no Liquid Glass, no glass sidebar
- ✓ Scene bridging + Liquid Glass + NSSplitView/NavigationSplitView with glass sidebar

## Area: menu-bar

**Primary signals:**
- `grep -r "\.commands\|CommandGroup\|CommandMenu" --include="*.swift"` — Menu commands defined
- `grep -r "\.keyboardShortcut" --include="*.swift"` — Keyboard shortcuts present
- `grep -r "MenuBarExtra" --include="*.swift"` — Menu bar app (if applicable)

**Quality signals:**
- Cmd+, opens Settings (Settings scene defined)
- Standard shortcuts implemented (Cmd+N, Cmd+S, Cmd+F where applicable)
- Custom keyboard shortcuts for app-specific actions
- `grep -r "NSMenu\|NSMenuItem" --include="*.swift"` — AppKit menus (if hybrid)

**Status:**
- ✗ No .commands, no keyboard shortcuts — macOS app without menu bar integration
- ⚠ Some shortcuts but missing standards (no Settings, no Cmd+F for searchable content)
- ✓ Full .commands + standard shortcuts + Settings scene + custom shortcuts for key actions

## Area: distribution

**Primary signals:**
- `glob **/*.entitlements` — Entitlements file exists
- `grep -r "com.apple.security.app-sandbox" --include="*.entitlements"` — Sandbox configured
- Code signing configured (check build settings or Tuist project)

**Quality signals:**
- `grep -r "com.apple.security.network.client" --include="*.entitlements"` — Network entitlement
- Hardened Runtime enabled
- `grep -r "PrivacyInfo" --include="*.xcprivacy"` — Privacy manifest present
- `grep -r "SUFeedURL\|SPUStandardUpdaterController\|import Sparkle" --include="*.swift" --include="*.plist"` — Sparkle configured (direct distribution)
- Universal Binary target (arm64 + x86_64)

**Status:**
- ✗ No entitlements, no signing — cannot distribute
- ⚠ Entitlements exist but sandbox misconfigured, or missing privacy manifest, or Intel-only
- ✓ Signed + entitlements + sandbox (if App Store) + notarized (if direct) + Universal Binary

## Area: liquid-glass

**Primary signals:**
- `grep -r "\.glassEffect\|NSGlassEffectView" --include="*.swift"` — Liquid Glass usage
- `grep -r "NSToolbar\|\.toolbar" --include="*.swift"` — Toolbar present (auto-glass)
- `grep -r "NavigationSplitView" --include="*.swift"` — Split view with glass sidebar

**Quality signals:**
- `grep -r "NSVisualEffectView\|\.background(.ultraThinMaterial)\|\.background(.regularMaterial)" --include="*.swift"` — Old materials (should migrate)
- `grep -r "presentationBackground\|presentationCornerRadius" --include="*.swift"` — Conflicts with glass
- `grep -r "prefersCompactControlSizeMetrics" --include="*.swift"` — Density configured
- `grep -r "NSItemBadge" --include="*.swift"` — Toolbar badges (Tahoe API)

**Status:**
- ✗ No Liquid Glass, no toolbar, no glass sidebar — pre-Tahoe appearance
- ⚠ Toolbar exists (auto-glass) but old materials remain, or `presentationBackground` conflicts
- ✓ Liquid Glass adopted, old materials removed, no conflicts, density configured

## Area: sandbox

**Primary signals:**
- `glob **/*.entitlements` — Entitlements file exists
- `grep -r "com.apple.security.app-sandbox" --include="*.entitlements"` — Sandbox enabled

**Quality signals:**
- File access scoped to user-selected only (no `com.apple.security.files.all` unless justified)
- Network entitlement only if app makes network requests
- Camera/microphone entitlements only if used
- `grep -r "com.apple.security.temporary-exception" --include="*.entitlements"` — Temporary exceptions (red flag)
- No unnecessary entitlements (principle of least privilege)

**Status:**
- ✗ No sandbox configured — cannot submit to App Store
- ⚠ Sandbox enabled but over-permissioned (temporary exceptions, broad file access)
- ✓ Sandbox enabled + minimal entitlements + scoped file access + no temporary exceptions

## Axiom Skills Reference

- `npx skills use CharlesWiltgen/Axiom@axiom-swiftui-26-ref` — Detect SwiftUI 26 API adoption gaps
- `npx skills use CharlesWiltgen/Axiom@axiom-liquid-glass` — Audit Liquid Glass adoption completeness
- `npx skills use CharlesWiltgen/Axiom@axiom-uikit-bridging` — Evaluate AppKit/SwiftUI bridging quality
- `npx skills use CharlesWiltgen/Axiom@axiom-app-store-submission` — Distribution readiness checks
- `npx skills use CharlesWiltgen/Axiom@axiom-shipping` — Release pipeline and signing validation
