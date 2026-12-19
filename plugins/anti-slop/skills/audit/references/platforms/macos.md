# macOS rules

Apply after the general rules. Read the deployment target first (`MACOSX_DEPLOYMENT_TARGET`, or `platforms:` in `Package.swift`). SwiftUI, AppKit and a mix of both are all valid.

The main tell is a phone interface in a window: large touch-sized controls, no menus, no shortcuts, one fixed size.

## Slop tells

```bash
# One fixed window size
git grep -nE --untracked '\.frame\(width: *[0-9]+, *height: *[0-9]+\)' -- '*.swift'
# Phone navigation in a desktop window
git grep -nE --untracked 'NavigationStack|\.tabItem|line\.3\.horizontal' -- '*.swift'
# Tap gestures used as buttons: no keyboard access
git grep -nE --untracked '\.onTapGesture' -- '*.swift'
# Custom glass, blur and hidden title bars
git grep -nE --untracked '\.glassEffect\(|NSGlassEffectView|NSVisualEffectView|\.(ultraThin|thin|regular)Material|titlebarAppearsTransparent|hiddenTitleBar' -- '*.swift'
# Stock colors and raw color values in views
git grep -nE --untracked 'Color\.(blue|red|green|purple|orange)|Color\((red|hex|hue):' -- '*.swift'
```

- Push navigation where a sidebar and a detail pane belong.
- Settings inside the main window, or as a card gallery, instead of a Settings window.
- Cards for tabular data. Use a table with sortable columns and selection.
- Sheets for everything. Inspectors, popovers and separate windows keep the context visible.
- Full-width buttons and phone-sized padding. Desktop controls are compact.
- Window buttons hidden or rebuilt for style.
- Actions that exist only as an icon in the window, with no menu item, tooltip or shortcut.

## Modernization

```bash
# Observation: @Observable needs macOS 14
git grep -nE --untracked '@StateObject|@ObservedObject|@EnvironmentObject|ObservableObject|@Published' -- '*.swift'
# Replaced API
git grep -nE --untracked 'NavigationView|activate\(ignoringOtherApps|\.foregroundColor\(|\.cornerRadius\(' -- '*.swift'
```

- On macOS 26 and later, standard toolbars and sidebars take the system glass appearance. Custom backgrounds behind them usually fight it. Try removing the custom background first.
- `NSVisualEffectView` is not deprecated. Replace it only where it clashes with the current system look.
- Rewriting AppKit in SwiftUI is not modernization by itself. Suggest it only if it removes a real problem.

## Quality checks

```bash
# Menus, shortcuts and Settings
git grep -nE --untracked 'CommandMenu|CommandGroup|\.commands|keyboardShortcut|Settings[[:space:]]*\{|NSMenuItem' -- '*.swift'
# Window sizing
git grep -nE --untracked 'minWidth|minSize|defaultSize|windowResizability' -- '*.swift'
# Entitlements that widen access
git grep -nE --untracked 'temporary-exception|disable-library-validation|allow-unsigned-executable-memory|files\.all' -- '*.entitlements'
# Sensitive values in UserDefaults
git grep -nEi --untracked '(UserDefaults|@AppStorage).*(token|password|secret|credential)' -- '*.swift'
# Shell commands built from strings
git grep -nE --untracked 'Process\(\)|/bin/(sh|bash|zsh)|NSAppleScript' -- '*.swift'
```

**Menus and keyboard**

- [ ] Every important action is in the menu bar, and the menu item is disabled when it does not apply.
- [ ] Standard shortcuts do the standard thing: Command-comma for Settings, Command-N, Command-F, Command-W, Command-Z.
- [ ] Undo works for edits and deletions.
- [ ] The whole interface works from the keyboard, with a visible focus ring.

**Windows**

- [ ] Windows have a sensible minimum size and the content reflows between minimum and full screen.
- [ ] Position, size and sidebar state survive a relaunch.
- [ ] Closing the last window behaves as the app type suggests: document and utility apps differ.
- [ ] No critical controls sit at the very bottom of a window, where they are often off screen.

**Pointer**

- [ ] Icon-only buttons have a tooltip (`.help`) and an accessibility label.
- [ ] Lists and tables support multiple selection, double-click and a context menu where people expect them.
- [ ] Files and text can be dragged in and out if the app handles them.

**Access and safety**

- [ ] Entitlements match features that exist. Each temporary exception has a written reason.
- [ ] File access goes through the open panel or a saved bookmark, not a broad entitlement.
- [ ] Tokens are in the Keychain. No user text reaches a shell command.

**Text and cost**

- [ ] Text is at least 10 pt; the default body size is 13 pt. Check light, dark and increased contrast.
- [ ] A menu bar or background app does not poll while idle.

## Usually not a finding

- A small utility with one window of fixed size, if the content is fixed too.
- A menu bar app with no main window.
- No sandbox in an app distributed outside the Mac App Store. Note it under security, with the reason to consider it.
- The system font and accent color.
