# tvOS Focus Engine

Comprehensive reference for focus-based interaction on Apple TV. tvOS has NO touch — everything is driven by the focus engine and Siri Remote.

> **Axiom skill:** `npx skills use CharlesWiltgen/Axiom@axiom-tvos` — invoke for deeper focus engine questions and WWDC session references.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. Focus engine decisions depend on:
- **Content type** — media, games, commerce, utilities drive different focus patterns
- **Navigation depth** — persona workflows determine how many focus layers are needed
- **Competitive landscape** — how do competitor tvOS apps handle focus?

Do not proceed without this file.

## Core Principles

1. **No touch.** Users navigate by moving focus with the Siri Remote trackpad.
2. **No haptics.** Apple TV has no Taptic Engine. Use audio feedback instead.
3. **No WebView.** WKWebView/SFSafariViewController do not exist on tvOS.
4. **One focused item at a time.** The focus engine manages a single focused element.
5. **The system owns focus movement.** You influence it, you do not control it directly.

## @FocusState

Tracks which element has focus. Use for conditional UI and programmatic focus control.

```swift
struct ContentView: View {
    @FocusState private var focusedField: Field?

    enum Field: Hashable {
        case search, firstItem, playButton
    }

    var body: some View {
        VStack {
            TextField("Search", text: $query)
                .focused($focusedField, equals: .search)

            Button("Play") { startPlayback() }
                .focused($focusedField, equals: .playButton)
        }
        .onAppear { focusedField = .firstItem }
    }
}
```

## Focus Modifiers

| Modifier | Purpose |
|----------|---------|
| `.focusable()` | Makes a custom view focusable |
| `.focused($binding, equals:)` | Binds focus state to a specific value |
| `.prefersDefaultFocus(in:)` | Sets which view gets focus when a scope appears |
| `.focusScope(_:)` | Creates a named focus scope for grouping |
| `.focusSection()` | Declares a focus section for directional navigation |

### Default Focus

```swift
@Namespace private var mainNamespace

var body: some View {
    HStack {
        sidebar
        contentArea
            .focusScope(mainNamespace)
    }
    .prefersDefaultFocus(in: mainNamespace)
}
```

### Focus-Dependent UI

```swift
struct FocusableCard: View {
    @Environment(\.isFocused) private var isFocused

    var body: some View {
        VStack {
            Image(item.posterURL)
            if isFocused {
                Text(item.title)
                    .font(.headline)
                    .transition(.opacity)
            }
        }
        .scaleEffect(isFocused ? 1.1 : 1.0)
        .animation(.easeInOut(duration: 0.2), value: isFocused)
    }
}
```

### Programmatic Focus Reset

```swift
@Environment(\.resetFocus) private var resetFocus
@Namespace private var screenNamespace

Button("Reset") {
    resetFocus(in: screenNamespace)
}
```

## Custom Focus Navigation — onMoveCommand

Override directional navigation for custom layouts:

```swift
.onMoveCommand { direction in
    switch direction {
    case .left:  selectPrevious()
    case .right: selectNext()
    case .up:    scrollUp()
    case .down:  scrollDown()
    @unknown default: break
    }
}
```

Use sparingly. The system focus engine handles most layouts correctly.

## CardButtonStyle

The native tvOS button style. Provides lift-on-focus, parallax, and shadow automatically.

```swift
Button("Watch Now") { startPlayback() }
    .buttonStyle(.card)
```

Always prefer `.card` over custom button styles for standard TV interactions.

## Context Menus (Long-Press)

Long-press the Siri Remote trackpad to show contextual actions:

```swift
PosterView(item: movie)
    .contextMenu {
        Button("Add to Watchlist") { addToWatchlist(movie) }
        Button("Play Trailer") { playTrailer(movie) }
        Button("More Info") { showDetail(movie) }
    }
```

## Focus Guides

Bridge focus gaps when elements are misaligned:

```swift
HStack {
    sidebar   // tall, left side
    VStack {
        topContent    // shorter, right side
        bottomContent // below topContent
    }
}
// If focus can't naturally move from sidebar to bottomContent,
// add a focusGuide to bridge the gap
```

## Siri Remote Input

| Input | Handler | Use For |
|-------|---------|---------|
| Swipe (trackpad) | Focus engine (automatic) | Navigation between focusable items |
| Click (trackpad center) | Button action / `.onTapGesture` | Selection, activation |
| Menu button | `.onExitCommand` | Back navigation, dismiss |
| Play/Pause | `.onPlayPauseCommand` | Media playback toggle |
| Directional | `.onMoveCommand` | Custom navigation override |

```swift
.onExitCommand {
    if isShowingOverlay {
        dismissOverlay()
    }
}

.onPlayPauseCommand {
    togglePlayback()
}
```

## Anti-Patterns

| Do NOT | Do Instead |
|--------|------------|
| Use `UITapGestureRecognizer` | Use SwiftUI Button or `.onTapGesture` |
| Use `UISwipeGestureRecognizer` | Let the focus engine handle navigation |
| Add haptic feedback | Use audio feedback via `AVAudioPlayer` |
| Use WKWebView | Display content natively or use deep links |
| Force focus movement imperatively | Use `.prefersDefaultFocus()` and focus scopes |
| Make every pixel interactive | Only focusable items should respond to input |
| Use small touch targets | Everything must be large enough for 10-foot viewing |
