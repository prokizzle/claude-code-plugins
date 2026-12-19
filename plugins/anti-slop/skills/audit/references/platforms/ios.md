# iOS rules

Apply after the general rules. Read the deployment target first (`IPHONEOS_DEPLOYMENT_TARGET`, or `platforms:` in `Package.swift`). Report a modernization item only if the target allows the replacement. Follow the architecture the project already uses; none of these rules requires a particular one.

The searches use `git grep` so that ignored and vendored files are skipped. A match is a candidate, not a finding: read the code before you report it.

## Slop tells

```bash
# Stock colors and raw color values in views, bypassing the project's tokens
git grep -nE --untracked 'Color\.(blue|red|green|purple|orange|pink|gray)|Color\((red|hex|hue):' -- '*.swift'
# The same card on every surface
git grep -cE --untracked 'RoundedRectangle\(cornerRadius|\.cornerRadius\(|\.shadow\(' -- '*.swift'
# Glass and blur used as decoration
git grep -nE --untracked '\.glassEffect\(|\.(ultraThin|thin|regular)Material' -- '*.swift'
# Gradients and celebration effects
git grep -nEi --untracked 'LinearGradient|confetti|particle|sparkles' -- '*.swift'
# Implicit stock animation with no value to animate
git grep -nE --untracked '\.animation\(\.[A-Za-z]+(\([^)]*\))?\)' -- '*.swift'
# Work started by hand where .task would cancel itself
git grep -nE --untracked -A3 '\.onAppear' -- '*.swift'
```

- Every content block is a rounded card with a shadow, including settings rows. Use `List` or `Form` sections when the content is a list or a form.
- Glass or material covers content instead of floating controls, so nothing stands above anything else.
- Metric tiles in a `LazyVGrid` in an app whose subject is not metrics.
- A large title, subtitle and image at the top of every screen, including lists and settings.
- One spacing value and one corner radius everywhere, so related items do not group.
- `sparkles`, `star` and `bolt` symbols as decoration, or a different symbol style on each screen.
- Empty states with an illustration and no action.
- A protocol, a manager and a service for a type with one implementation and no test double.
- `GeometryReader` for layouts that stacks, `ViewThatFits`, `containerRelativeFrame` or `Layout` can express.
- `AnyView`, or views split into dozens of one-use subviews that only pass parameters along.
- `MainActor.run`, `@unchecked Sendable` or `nonisolated(unsafe)` added to silence the compiler, with no reason given.

## Modernization

```bash
# Observation: @Observable needs iOS 17
git grep -nE --untracked '@StateObject|@ObservedObject|@EnvironmentObject|ObservableObject|@Published' -- '*.swift'
# Replaced SwiftUI API
git grep -nE --untracked 'NavigationView|\.foregroundColor\(|\.cornerRadius\(|\.navigationBarItems\(' -- '*.swift'
# UIScreen.main is deprecated from iOS 26
git grep -nE --untracked 'UIScreen\.main' -- '*.swift'
# Main-queue hops inside code that is already async
git grep -nE --untracked 'DispatchQueue\.main\.(async|sync)' -- '*.swift'
# Custom sheet and bar backgrounds that can hide the system appearance on iOS 26
git grep -nE --untracked 'presentationBackground\(|toolbarBackground\(' -- '*.swift'
# Full-screen compatibility key, in the plist or as a build setting
git grep -nE --untracked 'UIRequiresFullScreen' -- '*.plist' '*.pbxproj' '*.xcconfig' '*.yml' '*.swift'
```

| Old | Replacement | Needs |
|---|---|---|
| `ObservableObject`, `@Published` | `@Observable`, held in `@State` or read with `@Environment(Type.self)` | iOS 17 |
| `NavigationView` | `NavigationStack` or `NavigationSplitView` | iOS 16 |
| `.foregroundColor`, `.cornerRadius` | `.foregroundStyle`, `.clipShape` | iOS 15 |
| `WKWebView` wrapper for a simple page | SwiftUI `WebView` | iOS 26 |
| `UIRequiresFullScreen` | Layouts that resize. The key is deprecated from iOS 26 and no longer prevents resizing for apps built with the iOS 27 SDK | remove when layouts resize |

- Migrate one observable type and all of its views together. A half-migrated type stops updating its views without an error.
- `ObservableObject`, Core Data, UIKit and `.strings` files still work. Note them as options, not defects, unless the project has started to move away from them.
- Mixed old and new patterns in one app are a stronger finding than consistent old ones.

## Quality checks

```bash
# Errors discarded, or turned into crashes
git grep -nE --untracked 'try\?|try!|as!|catch[[:space:]]*\{[[:space:]]*\}' -- '*.swift'
# Fixed text sizes that ignore Dynamic Type
git grep -nE --untracked '\.system\(size:|UIFont\.systemFont\(ofSize:' -- '*.swift'
# Tap gestures used as buttons: no button trait, no press state
git grep -nE --untracked '\.onTapGesture' -- '*.swift'
# Sensitive values in UserDefaults
git grep -nEi --untracked '(UserDefaults|@AppStorage).*(token|password|secret|credential)' -- '*.swift'
# Transport security switched off
git grep -nE --untracked 'NSAllowsArbitraryLoads' -- '*.plist'
# Formatters created again on each render
git grep -nE --untracked '(Date|Number)Formatter\(\)' -- '*.swift'
```

- **Accessibility:** icon-only buttons have an `accessibilityLabel`; decorative images are hidden from VoiceOver; targets are at least 44x44 pt; text is at least 11 pt and still readable at the largest accessibility size; gesture-only actions have an `accessibilityAction`; motion respects `accessibilityReduceMotion`.
- **Appearance:** check light and dark mode, and increased contrast. Status never depends on color alone.
- **Errors:** `try?` is fine for `Task.sleep` and truly optional reads. It is a finding on network, storage and purchase code.
- **Memory:** look for stored closures, timers and notification observers that keep `self` alive.
- **Performance:** no sorting, filtering or decoding in `body`; long lists are lazy; `ForEach` identifiers are stable, not array indices or random values.
- **Security:** tokens are in the Keychain. An API key in the app binary is public, wherever the source keeps it.
- **Layout:** check the smallest supported phone, landscape if it is enabled, and the keyboard open over text fields.
- **Navigation:** deep links and restored state reach the right screen, and back always works.

## Usually not a finding

- SF Symbols for system actions such as back, share and search.
- System colors and fonts in an app that chose the system look on purpose and uses it everywhere.
- `@Observable` view models, or none at all. Both are normal.
