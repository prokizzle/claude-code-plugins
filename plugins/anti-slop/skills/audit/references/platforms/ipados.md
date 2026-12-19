# iPad Detection Rules

Detection signals for each iPad-specific area. Used by audit, refactor, and create to classify project state.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- **✗ Missing** — primary signals not found
- **⚠ Needs Work** — primary signals found but quality signals fail
- **✓ Good** — primary + quality signals pass

---

## Area: windowing

**Primary signals:**
- `grep -r "UIRequiresFullscreen" --include="*.plist"` — deprecated key present (bad)
- `grep -r "WindowGroup" --include="*.swift"` — SwiftUI scene definition
- `grep -r "GeometryReader\|ViewThatFits" --include="*.swift"` — adaptive layout code

**Quality signals:**
- No `UIRequiresFullscreen` key in any plist
- `grep -r "openWindow\|\.defaultSize" --include="*.swift"` — multi-window support
- Layout handles width < 400pt (compact) without clipping or horizontal scroll
- `grep -r "horizontalSizeClass\|verticalSizeClass" --include="*.swift"` — size class awareness
- No hardcoded widths/heights in primary views (`grep -r "\.frame(width:" --include="*.swift"`)

**Status:**
- ✗ `UIRequiresFullscreen = YES` present; no adaptive layout; hardcoded frame sizes
- ⚠ `UIRequiresFullscreen` removed but layouts break at narrow widths; no `ViewThatFits`
- ✓ No fullscreen restriction; adaptive layouts; handles all window sizes gracefully

---

## Area: menu-bar

**Primary signals:**
- `grep -r "\.commands\b" --include="*.swift"` — menu bar commands defined
- `grep -r "CommandMenu\|CommandGroup" --include="*.swift"` — menu structure
- `grep -r "\.keyboardShortcut" --include="*.swift"` — keyboard shortcuts defined

**Quality signals:**
- Count: keyboard shortcuts vs primary actions (every primary action should have one)
- `grep -r "CommandGroup(replacing:" --include="*.swift"` — overrides default menu items appropriately
- Shortcuts discoverable via ⌘-hold overlay
- File/Edit/View menu structure follows platform conventions

**Status:**
- ✗ No `.commands {}` block; no keyboard shortcuts
- ⚠ Some shortcuts exist but no `.commands` menu; or menu defined but sparse
- ✓ `.commands` with full menu structure; all primary actions have keyboard shortcuts

---

## Area: navigation-adaptation

**Primary signals:**
- `grep -r "NavigationSplitView" --include="*.swift"` — split navigation present
- `grep -r "columnVisibility\|NavigationSplitViewVisibility" --include="*.swift"` — column management
- `grep -r "navigationSplitViewStyle" --include="*.swift"` — split style configured

**Quality signals:**
- `grep -r "@SceneStorage.*sidebar\|@SceneStorage.*column" --include="*.swift"` — sidebar state persisted
- `grep -r "dismissColumn\|NavigationSplitViewColumn" --include="*.swift"` — programmatic column control
- Sidebar collapses gracefully in compact width
- Three-column layout used where content hierarchy warrants it

**Status:**
- ✗ No `NavigationSplitView`; uses `NavigationStack` only (phone-only navigation)
- ⚠ `NavigationSplitView` present but no column visibility management; sidebar doesn't persist state
- ✓ `NavigationSplitView` with visibility management; sidebar state persisted; columns adapt to width

---

## Area: pointer-interaction

**Primary signals:**
- `grep -r "\.onHover\|\.hoverEffect" --include="*.swift"` — hover states defined
- `grep -r "\.contentShape" --include="*.swift"` — hit target shaping

**Quality signals:**
- Count: interactive elements with `.onHover` or `.hoverEffect` vs total interactive elements
- `grep -r "hoverEffect(.lift)\|hoverEffect(.highlight)" --include="*.swift"` — specific hover styles
- Minimum hit target 44x44pt on all interactive elements
- No tiny tap targets that assume finger-only input

**Status:**
- ✗ No `.onHover` or `.hoverEffect` anywhere; touch-only design
- ⚠ Some hover effects but inconsistent; missing on key interactive elements
- ✓ All interactive elements have hover effects; pointer-optimized hit targets throughout

---

## Area: external-display

**Primary signals:**
- `grep -r "UIScreen\.screens\|UIScreen\.main" --include="*.swift"` — screen awareness (UIKit)
- `grep -r "defaultSize.*width.*1[0-9][0-9][0-9]" --include="*.swift"` — large default window sizes
- `grep -r "WindowGroup.*id.*presentation\|WindowGroup.*id.*external" --include="*.swift"` — dedicated external window

**Quality signals:**
- Content adapts to larger canvas (more columns, higher density)
- Not a 1:1 mirror of iPad screen
- Supports higher resolutions without blurry upscaling
- Controls stay on iPad, content extends to external display

**Status:**
- ✗ No external display awareness; would just mirror iPad screen
- ⚠ Detects external display but content is identical / mirrored
- ✓ Dedicated external display content; higher density; controls on iPad, content on display

---

## Area: drag-drop

**Primary signals:**
- `grep -r "\.draggable\|\.dropDestination" --include="*.swift"` — SwiftUI drag/drop
- `grep -r "Transferable" --include="*.swift"` — transfer protocol conformance
- `grep -r "TransferRepresentation\|CodableRepresentation\|ProxyRepresentation" --include="*.swift"` — transfer representations

**Quality signals:**
- `grep -r "UIDragInteraction\|UIDropInteraction" --include="*.swift"` — UIKit drag/drop (legacy but valid)
- Drag between own app windows supported
- Drag to/from other apps (text, images, URLs) supported
- Drop previews and insertion animations present

**Status:**
- ✗ No `.draggable`, no `.dropDestination`, no `Transferable` conformance
- ⚠ Some drag support but no `Transferable`; or drag within app but not between windows
- ✓ Full `Transferable` conformance; drag/drop between windows and apps; drop previews

---

## Summary Table Template

After running all areas, present results as:

```
| Area                   | Status | Primary Hits | Notes |
|------------------------|--------|-------------|-------|
| windowing              | ✓/⚠/✗ | count       | ...   |
| menu-bar               | ✓/⚠/✗ | count       | ...   |
| navigation-adaptation  | ✓/⚠/✗ | count       | ...   |
| pointer-interaction    | ✓/⚠/✗ | count       | ...   |
| external-display       | ✓/⚠/✗ | count       | ...   |
| drag-drop              | ✓/⚠/✗ | count       | ...   |
```
