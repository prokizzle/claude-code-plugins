# tvOS rules

Apply after the general rules, to the tvOS target. Read `TVOS_DEPLOYMENT_TARGET` first.

The main tell is a touch interface on a television. People sit across the room and move focus with a remote, so anything that cannot take focus cannot be used.

## Slop tells

```bash
# Touch gestures, which the remote does not produce in the same way
git grep -nE --untracked 'DragGesture|MagnifyGesture|UIPanGestureRecognizer|UIPinchGestureRecognizer|\.onTapGesture|\.swipeActions' -- '*.swift'
# Haptics: the Apple TV remote has none
git grep -nE --untracked '\.sensoryFeedback|UIImpactFeedbackGenerator|UINotificationFeedbackGenerator' -- '*.swift'
# Phone-sized text: anything below 23 pt
git grep -nE --untracked 'size: *(1?[0-9]|2[0-2])([^0-9.]|$)' -- '*.swift'
# Player controls built by hand
git grep -nE --untracked 'AVPlayerLayer|VideoPlayer\(|AVPlayerViewController' -- '*.swift'
```

- Phone copy such as "Tap to continue" or "Swipe left", or a feature that expects a web view. tvOS has no WebKit.
- Dense tables, long paragraphs or forms. Keep text to two or three lines.
- Small grid cells packed together, so a focused item covers its neighbors.
- A focused state that only changes color slightly. It must be obvious from across the room.
- The same scale and shadow effect written by hand on every item, where `.buttonStyle(.card)` gives the standard one.
- Sheets on top of sheets for browsing content.
- A hero carousel that moves by itself, or a background video that never stops.
- Custom transport controls that lose scrubbing, subtitles and audio selection.

## Modernization

```bash
# Observation: @Observable needs tvOS 17
git grep -nE --untracked '@StateObject|@ObservedObject|@EnvironmentObject|ObservableObject|@Published' -- '*.swift'
# Replaced SwiftUI API
git grep -nE --untracked 'NavigationView|\.foregroundColor\(|\.cornerRadius\(' -- '*.swift'
```

- Focus handled with UIKit notifications or manual offsets can often become `@FocusState`, `.focusSection()` and `.prefersDefaultFocus(_:in:)`. Change it only if the current code misbehaves or blocks other work.
- TVML and JavaScript templates are a rewrite, not a cleanup. Report them as a decision.

## Quality checks

```bash
# Focus
git grep -nE --untracked '@FocusState|\.focusable\(|\.focusSection\(|prefersDefaultFocus|\.isFocused|preferredFocusEnvironments' -- '*.swift'
# Remote buttons
git grep -nE --untracked '\.onExitCommand|\.onPlayPauseCommand|\.onMoveCommand' -- '*.swift'
# Files saved on the device
git grep -nE --untracked 'documentDirectory|documentsDirectory' -- '*.swift'
# Accessibility
git grep -nE --untracked 'accessibilityLabel|accessibilityReduceMotion' -- '*.swift'
```

**Focus**

- [ ] Each screen starts with focus on the most useful item.
- [ ] Every action can be reached with the directional pad, and no area traps focus.
- [ ] Focus returns to the same item after going back, and is not lost when content reloads.
- [ ] Gaps between uneven columns are bridged with focus sections, so a press never does nothing.
- [ ] Focused items have room to grow without covering text.

**Remote**

- [ ] Back closes the overlay or goes up one level. At the top level it leaves the app, so the app must not swallow it.
- [ ] Play/Pause controls playback wherever media is playing.
- [ ] Press-and-hold menus repeat actions that are also available elsewhere.

**Reading distance**

- [ ] Text is at least 23 pt; the default body size is 29 pt.
- [ ] Main content is inset 60 pt from the top and bottom, and 80 pt from the sides. Backgrounds can reach the edge.
- [ ] Text over artwork has a scrim or a solid area behind it.
- [ ] Thin lines and light font weights are avoided.

**Content and storage**

- [ ] The main sections are visible, and any item is about three levels from the top.
- [ ] Nothing important exists only on the device. The system can delete local files, so cached data can be fetched again, and user data is stored remotely.
- [ ] Typing is rare. Offer sign-in on a phone, and keep recent searches.
- [ ] A Top Shelf extension, if there is one, shows current content and opens the right item.

**Accessibility and cost**

- [ ] Focusable items have VoiceOver labels. A poster's label is its title, not "image".
- [ ] Captions and audio descriptions are available where the content has them.
- [ ] Reduce Motion turns off parallax and large movement.
- [ ] Artwork is downsampled to its displayed size, and shelves load lazily.

## Usually not a finding

- `.onTapGesture` on a view that can take focus and also has a button alternative.
- `.onMoveCommand` in a game or a custom scrubber.
- No Top Shelf extension in an app without changing content.
- A sidebar instead of a tab bar, if focus works.
