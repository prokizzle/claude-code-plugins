# tvOS Detection Rules

Detection signals for each area. Used by all verb skills (init, create, refactor, audit) to classify project state.

> **Axiom skill:** `npx skills use CharlesWiltgen/Axiom@axiom-tvos` — invoke for deeper analysis when detection signals are ambiguous.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

## Area: focus-management

**Primary signals:**
- `grep -r "@FocusState" --include="*.swift"` — focus state tracking
- `grep -r "\.focusable()" --include="*.swift"` — custom views made focusable
- `grep -r "\.prefersDefaultFocus" --include="*.swift"` — default focus set

**Quality signals:**
- `grep -r "\.focusScope" --include="*.swift"` — named focus scopes used
- `grep -r "\.focusSection()" --include="*.swift"` — focus sections for directional nav
- `grep -r "@Environment.*isFocused" --include="*.swift"` — focus-dependent UI
- `grep -r "\.buttonStyle(.card)" --include="*.swift"` — CardButtonStyle used
- Count: custom views with `.focusable()` vs custom views without

**Status:**
- ✗ No `@FocusState`, no `.focusable()`, no focus management
- ⚠ Some focus state but missing default focus, no focus scopes, custom views not focusable
- ✓ `@FocusState` + `.prefersDefaultFocus()` + focus scopes + all interactive views focusable

## Area: navigation

**Primary signals:**
- `grep -r "TabView" --include="*.swift"` — top-level tab navigation
- `grep -r "ScrollView.*\.horizontal\|LazyHStack\|LazyHGrid" --include="*.swift"` — horizontal shelves
- `grep -r "NavigationStack\|NavigationLink" --include="*.swift"` — push navigation

**Quality signals:**
- `grep -r "NavigationSplitView" --include="*.swift"` — iPad sidebar pattern (bad on tvOS)
- `grep -r "\.sheet(" --include="*.swift"` — modal sheets (avoid for browsing)
- Count: horizontal shelves as primary browse pattern
- Check: Tab > Shelf > Detail (3 levels max)

**Status:**
- ✗ No TabView, no horizontal shelves, no navigation structure
- ⚠ TabView exists but no horizontal shelves; or deep nav hierarchy (>3 levels); or sidebar used
- ✓ TabView + horizontal shelves + flat navigation (3 levels max)

## Area: remote-input

**Primary signals:**
- `grep -r "\.onMoveCommand\|\.onExitCommand\|\.onPlayPauseCommand" --include="*.swift"` — Siri Remote handlers
- `grep -r "\.contextMenu" --include="*.swift"` — long-press context menus

**Quality signals:**
- `grep -r "UITapGestureRecognizer\|UISwipeGestureRecognizer" --include="*.swift"` — UIKit touch (bad)
- `grep -r "\.onTapGesture\|\.gesture(DragGesture" --include="*.swift"` — touch gestures (suspicious)
- `grep -r "\.sensoryFeedback\|UIImpactFeedbackGenerator\|UINotificationFeedbackGenerator" --include="*.swift"` — haptics (bad)
- Check: `.onExitCommand` used for back/dismiss navigation

**Status:**
- ✗ Touch gesture recognizers present, no remote command handlers
- ⚠ Some remote handlers but touch gestures also present; or haptic feedback used
- ✓ Remote commands handled, no touch gestures, no haptics, audio feedback used instead

## Area: top-shelf

**Primary signals:**
- `glob **/*TopShelf*` — Top Shelf extension target
- `grep -r "TopShelfProvider\|TopShelfContentProvider" --include="*.swift"` — provider implementation
- `glob **/*.entitlements` containing `com.apple.developer.top-shelf` — entitlement

**Quality signals:**
- `grep -r "TopShelfSectionedContent\|TopShelfInsetContent" --include="*.swift"` — content style
- Check: Top Shelf images at correct resolution (see `tvos-hig.md` specs)
- Check: dynamic content (not hardcoded placeholder items)

**Status:**
- ✗ No Top Shelf extension target, no provider
- ⚠ Extension exists but static placeholder content or wrong image sizes
- ✓ Top Shelf extension + dynamic content + correct image sizes

## Area: typography-10ft

**Primary signals:**
- `grep -r "\.font(.*\.system.*size:" --include="*.swift"` — custom font sizes
- `grep -r "\.font(.*\.title\|\.font(.*\.headline\|\.font(.*\.body" --include="*.swift"` — system styles

**Quality signals:**
- Check: no font size below 21pt (grep for `size: [0-9]` and `size: 1[0-9]` and `size: 20`)
- Check: body text at minimum 29pt
- Check: titles at minimum 48pt
- `grep -r "\.font(.*\.caption2\|\.font(.*\.footnote" --include="*.swift"` — very small styles (warn)

**Status:**
- ✗ No explicit font sizing, or font sizes below 21pt detected
- ⚠ Some font sizes correct but body text below 29pt or titles below 48pt
- ✓ All text meets 10-foot minimums: body 29pt+, titles 48pt+, nothing below 21pt

## Area: storage

**Primary signals:**
- `grep -r "FileManager.*documentsDirectory\|\.documentDirectory" --include="*.swift"` — Documents dir (bad)
- `grep -r "UserDefaults\|@AppStorage" --include="*.swift"` — local preferences
- `grep -r "import CloudKit\|CKContainer" --include="*.swift"` — cloud sync

**Quality signals:**
- Check: no Documents directory usage (tvOS has no persistent local storage guarantee)
- Check: UserDefaults for small preferences only
- Check: CloudKit or remote API for persistent data
- `grep -r "import CoreData\|NSPersistentContainer" --include="*.swift"` — Core Data (limited on tvOS)

**Status:**
- ✗ Documents directory usage found (unreliable on tvOS)
- ⚠ Heavy local storage without cloud backup strategy
- ✓ UserDefaults for preferences, CloudKit/remote API for persistent data

## Area: accessibility

**Primary signals:**
- `grep -r "\.accessibilityLabel\|\.accessibilityHint\|\.accessibilityValue" --include="*.swift"` — labels
- `grep -r "accessibilityReduceMotion" --include="*.swift"` — reduce motion support

**Quality signals:**
- Count: focusable elements with accessibility labels vs without
- `grep -r "\.accessibilityElement(children:" --include="*.swift"` — grouped elements
- `grep -r "\.accessibilityAction" --include="*.swift"` — custom accessibility actions
- Check: all images have `.accessibilityLabel` or are marked `.accessibilityHidden`
- Check: VoiceOver tested (all focus paths reachable, logical reading order)

**Status:**
- ✗ No accessibility labels, no reduce motion support
- ⚠ Some labels but incomplete coverage; reduce motion not checked
- ✓ Full VoiceOver labels + reduce motion + logical focus order + audio descriptions

## Summary Template

```
tvOS Detection Report
═════════════════════

  focus-management: ✓ @FocusState + scopes + CardButtonStyle
  navigation:       ⚠ TabView present, missing horizontal shelves
  remote-input:     ✗ UITapGestureRecognizer found in 3 files
  top-shelf:        ✗ No Top Shelf extension
  typography-10ft:  ⚠ 2 views have body text at 24pt (below 29pt min)
  storage:          ✓ UserDefaults + CloudKit, no Documents dir
  accessibility:    ⚠ 5 focusable elements missing labels

Overall: 2/7 passing, 3 warnings, 2 failing

Recommended actions:
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (refactor mode)  → fix remote-input, typography
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (init mode)      → add Top Shelf extension
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-tvos` (create mode)    → add horizontal shelves
```
